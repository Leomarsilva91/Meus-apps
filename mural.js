/* mural.js: stories (somem em 24 h) e feed (fica) em cada app, com nome próprio.
   Cada app define antes deste arquivo:
   window.MURAL_CFG = { nome:'Resenha', ic:'🏟️', cor:'#0F7B4F', ancora:function(){ return {el:..., modo:'antes'|'dentro'} ou null }, nick:function(){...}, adm:function(){...} }
   Dados (cada pessoa escreve só no próprio documento):
   mur/{uid} = {nick, items:[{id,tp:'s'|'f',x,u,img,bg,at,exp}]}   murp/{uid} = aplausos   murd/{uid} = denúncias */
(function () {
  if (window.__murgal) return; window.__murgal = 1;
  var C = window.MURAL_CFG; if (!C) return;
  var DB = null, R = null, UID = null, ON = 0, MU = {}, MP = {}, MD = {}, PG = 0, PP = 8, F = null;
  var CORES = ['#0F7B4F', '#3A3B9C', '#B45309', '#BE185D', '#0E7490', '#1F2937'];
  function lg() { try { return !!(window.IA_AUTH && IA_AUTH.logado && IA_AUTH.logado()); } catch (_) { return false; } }
  function nick() { try { var n = C.nick && C.nick(); if (n) return String(n).slice(0, 30); } catch (_) {} if (C.soApelido) return 'Alguém'; try { var m = IA_AUTH.nome(); if (m) return String(m).trim().split(' ')[0].slice(0, 20); } catch (_) {} return 'Alguém'; }
  function adm() { try { return !!(C.adm && C.adm()); } catch (_) { return false; } }
  function es(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tst(m) { try { (window.toast || function (t) { alert(t); })(m); } catch (_) {} }
  function dom(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (_) { return ''; } }
  function linkOk(u) { u = String(u || '').trim(); return /^https?:\/\/[^\s]+$/i.test(u) ? u.slice(0, 500) : ''; }
  function ago(t) { var s = Math.max(1, Math.round((Date.now() - t) / 1000)); if (s < 60) return 'agora'; var m = Math.round(s / 60); if (m < 60) return 'há ' + m + ' min'; var h = Math.round(m / 60); if (h < 24) return 'há ' + h + ' h'; var d = Math.round(h / 24); return 'há ' + d + ' d'; }
  function cor() { return C.cor || '#0F7B4F'; }

  async function liga() {
    if (ON) return; var cl = window.claude; if (!cl || !cl.use) return; ON = 1;
    try { var u = await cl.use('user'); if (u) UID = await u.id(); } catch (_) {}
    try { DB = lg() ? await cl.use('db') : null; } catch (_) { DB = null; }
    R = DB; if (!R) { try { R = await cl.use('dbany'); } catch (_) { R = null; } }
    if (!R) { ON = 0; return; }
    var lis = function (c, f) { try { R.collection(c).onSnapshot(function (sn) { var o = {}; sn.docs.forEach(function (d) { o[d.id] = d.data() || {}; }); f(o); mostra(); if (document.getElementById('murfd')) desenhaFeed(); if (document.getElementById('murpvw')) desenhaPV(); if (document.getElementById('murss')) desenhaSS(); if (C.mudou) { clearTimeout(lis.t); lis.t = setTimeout(function () { try { C.mudou(); } catch (_) {} }, 400); } }, function () {}); } catch (_) {} };
    lis('mur', function (o) { MU = o; acertaNick(); }); lis('murc', function (o) { MC = o; if (document.getElementById('murcm')) { desenhaCom(); if (CMK) cvVisto(CMK); } cvMostra(); }); lis('murp', function (o) { MP = o; }); lis('murd', function (o) { MD = o; });
  }
  /* se o nome da pessoa mudou (ou estava como "Alguém"), corrige nas publicações dela */
  var NKT = 0;
  /* id do autor no app (ex.: Contratante&Trabalhador liga a publicação ao perfil do profissional) */
  function tid() { try { return String((C.tid && C.tid()) || ''); } catch (_) { return ''; } }
  function comTid(o) { var t = tid(); if (t) o.tid = t; return o; }
  function acertaNick() { try { if (!DB || !UID || NKT) return; var me = MU[UID], n = nick(), t = tid(); if (!me || !n || n === 'Alguém' || (me.nick === n && (!t || me.tid === t))) return; NKT = 1; DB.collection('mur').doc(UID).set(comTid(Object.assign({}, me, { nick: n }))).catch(function () {}).then(function () { setTimeout(function () { NKT = 0; }, 30000); }); } catch (_) {} }
  setInterval(acertaNick, 15000);
  function denuncias(k) { var n = 0, eu = 0; Object.keys(MD).forEach(function (u) { (MD[u].items || []).forEach(function (i) { if (i.k === k) { n += i.a ? 3 : 1; if (u === UID) eu = 1; } }); }); return { n: n, eu: eu }; }
  function posts(tp) {
    var L = [], now = Date.now();
    Object.keys(MU).forEach(function (u) { (MU[u].items || []).forEach(function (p) {
      if (!p || !p.id || p.tp !== tp) return; if (tp === 's' && (p.exp || 0) <= now) return;
      var k = u + '|' + p.id, d = denuncias(k); if ((d.n >= 3 || d.eu) && u !== UID && !adm()) return;
      L.push(Object.assign({}, p, { au: u, tid: MU[u].tid || '', nick: p.eq && C.equipe ? C.equipe : (MU[u].nick || 'Alguém'), k: k, den: d.n }));
    }); });
    return L.sort(function (a, b) { return b.at - a.at; });
  }
  var MC = {}, CMK = null;
  function comentarios(k) { var L = []; Object.keys(MC).forEach(function (u) { (MC[u].items || []).forEach(function (i) { if (i && i.k === k && i.x) L.push({ u: u, nick: MC[u].nick || 'Alguém', id: i.id, x: i.x, at: i.at || 0 }); }); }); return L.sort(function (a, b) { return a.at - b.at; }); }
  function abreCom(k) { CMK = k; try { cvVisto(k); } catch (_) {} ov('murcm', ''); desenhaCom(); setTimeout(function () { var t = document.getElementById('murcx'); if (t) t.focus(); }, 80); }
  function desenhaCom() {
    var o = document.getElementById('murcm'); if (!o || !CMK) return; var p = posts('f').filter(function (x) { return x.k === CMK; })[0], L = comentarios(CMK), cx = o.querySelector('.mur-f'), y = cx ? cx.scrollTop : 0, rasc = CMENV ? '' : ((document.getElementById('murcx') || {}).value || '');
    var h = '<div class="mur-top"><b style="font-size:18px">💬 Comentários' + (L.length ? ' (' + L.length + ')' : '') + '</b><button type="button" class="mur-x" data-murfx="murcm">Fechar</button></div>'
      + (p ? '<div style="background:#f1f5f9;border-radius:12px;padding:8px 10px;font-size:14px;color:#334155"><b>' + es(p.au === UID ? 'Você' : p.nick) + ':</b> ' + es(String(p.x || (p.img ? '📷 Foto' : '')).slice(0, 160)) + '</div>' : '')
      + (L.length ? L.map(function (c) { var meu = c.u === UID; return '<div style="display:grid;gap:2px;border-bottom:1px solid #e2e8f0;padding:6px 0"><span style="font-size:13px;color:#64748b"><b style="color:#0f172a">' + es(meu ? 'Você' : c.nick) + '</b> · ' + ago(c.at) + '</span><span style="white-space:pre-wrap;overflow-wrap:anywhere">' + es(c.x) + '</span>' + (meu || adm() ? '<button type="button" class="mur-ch" data-murcdel="' + es(c.u + '|' + c.id) + '" style="justify-self:start;min-height:32px;font-size:13px">🗑 Apagar</button>' : '') + '</div>'; }).join('') : '<span class="mur-vz">Ninguém comentou ainda. Seja o primeiro!</span>')
      + '<textarea id="murcx" maxlength="1500" rows="3" placeholder="Escreva seu comentário…" style="width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:12px;padding:10px;font:inherit"></textarea>'
      + '<button type="button" class="mur-p" data-murcok="1" style="min-height:46px">Enviar comentário</button>';
    if (!cx) { o.innerHTML = folha(h); cx = o.querySelector('.mur-f'); } else cx.innerHTML = h;
    var t = document.getElementById('murcx'); if (t && rasc) t.value = rasc; cx.scrollTop = y;
  }
  var CMENV = 0;
  async function comenta() { var t = document.getElementById('murcx'), x = t ? t.value.trim().slice(0, 1500) : ''; if (!x) { tst('Escreva o comentário.'); return; } if (!CMK || CMENV) return; var k = CMK; CMENV = 1; var o = null; try { o = await meuDoc('murc', function (L) { return L.concat([{ id: 'c' + Date.now().toString(36), k: k, x: x, at: Date.now() }]); }); } finally { CMENV = 0; }
    if (o) { MC[UID] = o; var tt = document.getElementById('murcx'); if (tt) tt.value = ''; var ov2 = document.getElementById('murcm'); if (ov2) ov2.remove(); CMK = null; tst('Comentário enviado.'); mostra(); if (document.getElementById('murfd')) desenhaFeed(); if (document.getElementById('murpvw')) desenhaPV(); } }
  /* ---------- aviso: comentaram na sua publicação ou citaram você (@apelido) ---------- */
  var CVK = 'mur_cmv_' + String(C.nome || 'mural');
  function cvLe() { try { var o = JSON.parse(localStorage.getItem(CVK) || 'null'); if (o && o.b) return o; } catch (_) {} var n = { b: Date.now(), v: {} }; try { localStorage.setItem(CVK, JSON.stringify(n)); } catch (_) {} return n; }
  function cvGrava(o) { try { var ks = Object.keys(o.v); if (ks.length > 400) ks.slice(0, ks.length - 400).forEach(function (k) { delete o.v[k]; }); localStorage.setItem(CVK, JSON.stringify(o)); } catch (_) {} }
  function nrm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function cvNovos() { if (!UID) return []; var S0 = cvLe(), meus = {}, eu = nrm(nick()), R = [];
    ((MU[UID] || {}).items || []).forEach(function (i) { if (i && i.tp === 'f') meus[UID + '|' + i.id] = i; });
    Object.keys(MC).forEach(function (u) { if (u === UID) return; (MC[u].items || []).forEach(function (c) { if (!c || !c.x || !c.k || (c.at || 0) <= S0.b || S0.v[u + '|' + c.id]) return; var cita = eu && eu !== 'alguem' && nrm(c.x).indexOf('@' + eu) >= 0; if (meus[c.k] || cita) R.push({ id: u + '|' + c.id, k: c.k, x: c.x, at: c.at, nick: MC[u].nick || 'Alguém', cita: !meus[c.k] }); }); });
    return R.sort(function (a, b) { return b.at - a.at; }); }
  function cvVisto(k) { var o = cvLe(), ch = 0; Object.keys(MC).forEach(function (u) { (MC[u].items || []).forEach(function (c) { if (c && (!k || c.k === k) && !o.v[u + '|' + c.id]) { o.v[u + '|' + c.id] = 1; ch = 1; } }); }); if (ch) cvGrava(o); cvMostra(); }
  function cvMostra() { try { var L = cvNovos(), el = document.getElementById('murcv');
      if (!L.length) { if (el) el.remove(); return; }
      var h = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>💬 ' + (L.length === 1 ? 'Novo comentário para você' : L.length + ' novos comentários para você') + '</b><button type="button" class="mur-x" data-murcvx="1" aria-label="Marcar todos como vistos">✕</button></div>'
        + L.slice(0, 3).map(function (c) { return '<button type="button" data-murcvv="' + es(c.k) + '" style="display:block;width:100%;text-align:left;border:0;background:#f1f5f9;border-radius:10px;padding:8px 10px;margin-top:6px;font:inherit;cursor:pointer;color:inherit"><b>' + es(c.nick) + '</b> ' + (c.cita ? 'citou você num comentário' : 'comentou na sua publicação') + ': “' + es(String(c.x).slice(0, 90)) + '” <span style="color:#64748b;font-size:13px">· ' + ago(c.at) + ' · Ver ›</span></button>'; }).join('')
        + (L.length > 3 ? '<span style="font-size:13px;color:#64748b;display:block;margin-top:4px">e mais ' + (L.length - 3) + '…</span>' : '');
      if (!el) { el = document.createElement('div'); el.id = 'murcv'; el.setAttribute('role', 'status'); el.style.cssText = 'background:#fff;border:2px solid ' + cor() + ';border-radius:14px;padding:10px 12px;margin:8px 0;box-shadow:0 2px 10px rgba(0,0,0,.08);color:#0f172a'; }
      if (el.__h !== h) { el.innerHTML = h; el.__h = h; }
      var m = document.querySelector('main'); if (m) { if (m.firstChild !== el) m.insertBefore(el, m.firstChild); } else if (!el.parentNode) { el.style.position = 'fixed'; el.style.left = '10px'; el.style.right = '10px'; el.style.top = '70px'; el.style.zIndex = 9000; document.body.appendChild(el); }
    } catch (_) {} }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-murcvv],[data-murcvx]'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (b.dataset.murcvx) return cvVisto(null); var k = b.dataset.murcvv; cvVisto(k); abreCom(k); }, true);
  setInterval(function () { if (UID && !document.getElementById('murcv') && cvNovos().length) cvMostra(); }, 2500);
  async function apagaCom(v) { var pr = v.split('|'); if (pr[0] !== UID && !adm()) return; if (!confirm('Apagar este comentário?')) return; try { var ref = DB.collection('murc').doc(pr[0]), g = await ref.get(), o = (g.exists && g.data()) || {}; o.items = (o.items || []).filter(function (i) { return i.id !== pr[1]; }); await ref.set(o); MC[pr[0]] = o; desenhaCom(); if (document.getElementById('murfd')) desenhaFeed(); if (document.getElementById('murpvw')) desenhaPV(); } catch (_) { tst('Não consegui apagar agora.'); } }
  function palmas(k) { var n = 0, eu = false; Object.keys(MP).forEach(function (u) { if ((MP[u].items || []).some(function (i) { return i.k === k; })) { n++; if (u === UID) eu = true; } }); return { n: n, eu: eu }; }
  function vistos() { try { return JSON.parse(localStorage.getItem('mur_vis') || '{}'); } catch (_) { return {}; } }

  /* ---------- bolinhas de stories, botão no topo e faixa fina na tela inicial ---------- */
  function bolinhas(comNovo) {
    var S = posts('s'), vis = vistos(), por = {};
    S.forEach(function (p) { (por[p.au] = por[p.au] || []).push(p); });
    var autores = Object.keys(por).sort(function (a, b) { var na = por[a].some(function (p) { return !vis[p.k]; }), nb = por[b].some(function (p) { return !vis[p.k]; }); return (a === UID ? -1 : b === UID ? 1 : 0) || (nb - na) || (por[b][0].at - por[a][0].at); });
    return { n: autores.length, h: (comNovo ? '<button type="button" class="mur-b" data-murnovo="s" aria-label="Pôr ' + es(NOS()) + '"><span class="mur-c" style="background:#fff;color:' + cor() + ';border:2px dashed ' + cor() + '">＋</span><span class="mur-n">Pôr o seu</span></button>' : '')
      + autores.map(function (u) { var L = por[u], nv = L.some(function (p) { return !vis[p.k]; }), p0 = L[0]; return '<button type="button" class="mur-b" data-murver="' + es(u) + '" aria-label="Ver ' + es(NS()) + ' de ' + es(p0.nick) + '"><span class="mur-c" style="' + (p0.img ? 'background-image:url(' + p0.img + ');background-size:cover;background-position:center;' : 'background:' + es(p0.bg || cor()) + ';') + 'box-shadow:0 0 0 3px ' + (nv ? cor() : '#cbd5e1') + '">' + (p0.img ? '' : es(String(p0.nick).slice(0, 1).toUpperCase())) + '</span><span class="mur-n">' + es(u === UID ? 'Você' : p0.nick) + '</span></button>'; }).join('') };
  }
  function novidades() {
    var vis = vistos(), n = 0, ult = 0; try { ult = +localStorage.getItem('mur_ultf') || 0; } catch (_) {}
    posts('s').forEach(function (p) { if (p.au !== UID && !vis[p.k]) n++; });
    posts('f').forEach(function (p) { if (p.au !== UID && p.at > ult) n++; });
    return n;
  }
  function ancoraTopo() {
    try { if (C.topo) { var t = C.topo(); if (t) return t; } } catch (_) {}
    var L = [].slice.call(document.querySelectorAll('button,a,[role=button]')).filter(function (e) { var r = e.getBoundingClientRect(); return /conta|perfil|entrar/i.test(e.getAttribute('aria-label') || '') && r.width && r.top < 140 && r.top > -5; });
    return L[0] || null;
  }
  function NAF() { return C.naF || ('na ' + C.nome); }
  function NOS() { return C.noS || ('no ' + NS()); }
  function NS() { return C.nomeS || 'Momentos'; }
  function ICS() { return C.icS || '⏱️'; }
  function novS() { var vis = vistos(), n = 0; posts('s').forEach(function (p) { if (p.au !== UID && !vis[p.k]) n++; }); return n; }
  function botaoTopo() {
    if (C.semTopo) { var b0 = document.getElementById('murtop'); if (b0) b0.remove(); return; }
    var n = novS(), b = document.getElementById('murtop'), a = ancoraTopo();
    var h = '<span class="mur-ti" style="box-shadow:0 0 0 ' + (n ? '3px ' + cor() : '1px #cbd5e1') + '">' + es(ICS()) + '</span>' + (n ? '<span class="mur-bd">' + (n > 9 ? '9+' : n) + '</span>' : '');
    if (!b) { b = document.createElement('button'); b.id = 'murtop'; b.type = 'button'; b.className = 'mur-tb'; b.setAttribute('data-murss', '1'); }
    if (b.__h !== h) { b.innerHTML = h; b.__h = h; b.setAttribute('aria-label', NS() + ' (24 horas)' + (n ? ': ' + n + ' novidade' + (n > 1 ? 's' : '') : '')); }
    if (a && a.parentNode) { b.classList.remove('mur-solto'); if (a.previousSibling !== b) a.parentNode.insertBefore(b, a); }
    else { b.classList.add('mur-solto'); if (b.parentNode !== document.body) document.body.appendChild(b); }
  }
  /* feed no início do app (logo abaixo da marca): as últimas publicações lado a lado; os stories ficam só no botão do topo */
  function feedInicio() {
    var el = document.getElementById('murfh'), ref = null, an = null;
    if (typeof C.feedInicio === 'function') ref = C.feedInicio(); else { an = C.ancora && C.ancora(); if (!an || !an.el || !an.el.parentNode) an = null; }
    if ((!ref || !ref.parentNode) && !an) { if (el) el.remove(); return; }
    var lim = Date.now() - 7 * 86400000, L = posts('f').filter(function (p) { return (p.at || 0) >= lim; }).slice(0, 8), c = cor();
    var cards = L.map(function (p) { var meu = p.au === UID;
      return '<button type="button" class="mur-fhc" data-murpv="' + es(p.k) + '" aria-label="Publicação de ' + es(meu ? 'você' : p.nick) + '">'
        + '<span style="display:flex;gap:6px;align-items:center;min-width:0"><span class="mur-c" style="width:26px;height:26px;font-size:12px;background:' + c + ';flex:none">' + es(String(p.nick).slice(0, 1).toUpperCase()) + '</span><b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13.5px">' + es(meu ? 'Você' : p.nick) + '</b><span style="color:#64748b;font-size:12px;flex:none">' + ago(p.at) + '</span></span>'
        + (p.img ? '<img src="' + p.img + '" alt="" style="width:100%;height:118px;object-fit:cover;border-radius:10px">' : (p.vid ? vidTag(p.vid) : ''))
        + (p.ti ? '<b style="font-size:15px;line-height:1.25">' + es(p.ti) + '</b>' : '')+ (p.x ? '<span class="mur-fht" style="-webkit-line-clamp:' + (p.img ? 2 : 5) + '">' + es(p.x) + '</span>' : '') + '</button>'; }).join('');
    var h = C.compacto ? (function () { var T = posts('f'), vis = {}, th = [];
        T.forEach(function (p) { var k = p.au || p.nick; if (vis[k] || th.length >= 4) return; vis[k] = 1; var im = p.img || p.img2; th.push(im ? '<img class="mi" src="' + im + '" alt="">' : '<span class="mi" style="display:grid;place-items:center;font-size:16px">' + es(C.ic) + '</span>'); });
        return '<div style="display:flex;gap:8px;align-items:center"><button type="button" class="mur-lin" ' + (T.length ? 'data-murpv="' + es(T[0].k) + '"' : 'data-murnovo="f"') + ' aria-label="' + es(C.nome) + (T.length ? ': ver ' + T.length + ' publicações' : ': publicar a primeira') + '"><span style="display:flex;flex:none">' + (th.join('') || '<span class="mi" style="display:grid;place-items:center;font-size:18px">' + es(C.ic) + '</span>') + '</span><span style="flex:1;min-width:0;display:grid"><b style="font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + es(C.ic) + ' ' + es(C.nome) + '</b><span style="font-size:12.5px;color:#64748b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + es(T.length ? (C.subCompacto || 'Ver as publicações') + ' (' + T.length + ')' : (C.vazioCompacto || 'Seja o primeiro a publicar')) + '</span></span><span aria-hidden="true" style="font-size:20px;color:#64748b">›</span></button><button type="button" class="mur-ch" data-murnovo="f" aria-label="Publicar ' + es(C.naF || '') + '" style="min-height:48px;flex:none;font-weight:800">＋</button></div>'; })()
      : '<div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:16px">' + es(C.ic) + ' ' + es(C.nome) + '</b><button type="button" class="mur-ch" data-murnovo="f" style="min-height:40px">＋ Publicar</button><button type="button" class="mur-ch" data-murfeed="1" style="min-height:40px;font-weight:700">Ver tudo ›</button></div>'
      + (C.nota ? '<div class="mur-nota" style="font-size:12.5px;color:#64748b;line-height:1.3">' + es(C.nota) + '</div>' : '')
      + (L.length ? (function () { var G = [], ix = {};
          L.forEach(function (p) { var k = p.au || p.nick; if (ix[k] == null) { ix[k] = G.length; G.push({ p: p, n: 0 }); } G[ix[k]].n++; });
          return '<div class="mur-sqs" role="list" aria-label="Publicações por pessoa">' + G.map(function (g) { var p = g.p, meu = p.au === UID, nm = meu ? 'Você' : p.nick;
            var fundo = p.img && p.img2 ? '<img src="' + p.img2 + '" alt="" style="position:absolute;left:0;top:0;width:100%;height:50%;object-fit:cover"><img src="' + p.img + '" alt="" style="position:absolute;left:0;top:50%;width:100%;height:50%;object-fit:cover"><span style="position:absolute;left:0;right:0;top:50%;height:2px;background:#fff"></span>' : p.img ? '<img src="' + p.img + '" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">' : (p.vid && vidOk(p.vid) ? '<video src="' + es(vidOk(p.vid)) + '#t=0.5" muted playsinline preload="metadata" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000"></video><span style="position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:26px;text-shadow:0 1px 6px rgba(0,0,0,.6)">▶</span>' : '<span class="mur-sqt" style="background:' + es(p.bg || c) + '">' + es(String(p.ti || p.x || '').slice(0, 90)) + '</span>');
            return '<div class="mur-sqw' + (g.n > 1 ? ' tem' : '') + '" role="listitem"><button type="button" class="mur-sq" data-murpv="' + es(p.k) + '" aria-label="Publicação de ' + es(meu ? 'você' : p.nick) + (g.n > 1 ? ', ' + g.n + ' publicações' : '') + '">' + fundo
              + '<span class="mur-sqn"><span class="mur-c" style="width:22px;height:22px;font-size:11px;background:' + c + ';flex:none;border:2px solid #fff">' + es(String(p.nick).slice(0, 1).toUpperCase()) + '</span><b>' + es(nm) + '</b></span>'
              + '<span class="mur-sqa">' + ago(p.at) + '</span>' + (g.n > 1 ? '<span class="mur-sqc">' + g.n + '</span>' : '') + '</button></div>'; }).join('') + '</div>'; })() : '<button type="button" class="mur-fhc" data-murnovo="f" style="width:100%;flex:none;text-align:center;color:#475569">Ainda não tem publicação. Seja o primeiro a postar na ' + es(C.nome) + '! ＋</button>');
    if (!el) { el = document.createElement('section'); el.id = 'murfh'; el.setAttribute('aria-label', C.nome); }
    if (el.__h !== h) { el.innerHTML = h; el.__h = h; }
    if (ref) { if (ref.nextSibling !== el) ref.parentNode.insertBefore(el, ref.nextSibling); }
    else if (an.modo === 'dentro') { if (an.el.firstChild !== el) an.el.insertBefore(el, an.el.firstChild); }
    else if (an.el.previousSibling !== el) an.el.parentNode.insertBefore(el, an.el);
  }
  function mostra() {
    try {
      botaoTopo();
      if (C.feedInicio) { var bl = document.getElementById('murbl'); if (bl) bl.remove(); feedInicio(); return; }
      var a = C.ancora && C.ancora(), el = document.getElementById('murbl'), B = bolinhas(false);
      if (!a || !a.el || !B.n) { if (el) el.remove(); return; }
      var h = '<div class="mur-row" role="list" aria-label="' + es(NS()) + '">' + B.h + '<button type="button" class="mur-b" data-murfeed="1" aria-label="Abrir ' + es(C.nome) + '"><span class="mur-c" style="background:#fff;color:' + cor() + ';border:2px solid ' + cor() + ';font-size:24px">' + es(C.ic) + '</span><span class="mur-n">Ver tudo</span></button></div>';
      if (!el) { el = document.createElement('section'); el.id = 'murbl'; el.className = 'mur-bl'; el.setAttribute('aria-label', C.nome); }
      if (el.__h !== h) { el.innerHTML = h; el.__h = h; }
      if (a.modo === 'dentro') { if (a.el.firstChild !== el) a.el.insertBefore(el, a.el.firstChild); }
      else if (a.el.previousSibling !== el) a.el.parentNode.insertBefore(el, a.el);
    } catch (_) {}
  }

  /* ---------- telas sobrepostas ---------- */
  function ov(id, h, cheio) {
    var o = document.getElementById(id); if (o) o.remove();
    o = document.createElement('div'); o.id = id; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
    o.style.cssText = 'position:fixed;inset:0;z-index:2147480400;background:' + (cheio ? '#000' : 'rgba(10,12,20,.55)') + ';display:flex;align-items:' + (cheio ? 'stretch' : 'flex-end') + ';justify-content:center';
    o.innerHTML = h; o.addEventListener('click', function (e) { if (e.target === o) o.remove(); });
    document.body.appendChild(o); return o;
  }
  function folha(h) { return '<div class="mur-f">' + h + '</div>'; }

  function cartao(p) {
    var pa = palmas(p.k), meu = p.au === UID;
    return '<article class="mur-card" id="mp-' + es(String(p.k).replace(/[^A-Za-z0-9_-]/g, '_')) + '"><div style="display:flex;gap:8px;align-items:center"><span class="mur-c" style="width:38px;height:38px;font-size:16px;background:' + cor() + '">' + es(String(p.nick).slice(0, 1).toUpperCase()) + '</span><span style="flex:1;min-width:0"><b>' + es(meu ? 'Você' : p.nick) + '</b><br><span style="color:#64748b;font-size:13px">' + ago(p.at) + (p.ed ? ' · ✏️ editado' : '') + (p.den && adm() ? ' · 🚩 ' + p.den : '') + '</span></span></div>'
      + (p.ti ? '<h3 style="margin:2px 0 0;font:800 21px/1.25 system-ui;color:#0f172a">' + es(p.ti) + '</h3>' : '')
      + (p.mu ? '<a href="' + es(p.mu) + '" target="_blank" rel="noopener" class="mur-ch" style="justify-self:start;text-decoration:none">🎵 Ouvir a música · ' + es(dom(p.mu) || 'link') + '</a>' : '')
      + (p.x ? '<p style="margin:0;white-space:pre-wrap;overflow-wrap:anywhere">' + es(p.x) + '</p>' : '')
      + (p.img2 ? '<div style="position:relative"><img src="' + p.img2 + '" alt="Antes" style="width:100%;border-radius:12px;max-height:40vh;object-fit:cover"><span class="mur-adl">ANTES</span></div>' : '')
      + (p.img ? '<div style="position:relative"><img src="' + p.img + '" alt="' + (p.img2 ? 'Depois' : 'Foto publicada por ' + es(p.nick)) + '" style="width:100%;border-radius:12px;max-height:' + (p.img2 ? '40' : '60') + 'vh;object-fit:cover">' + (p.img2 ? '<span class="mur-adl" style="background:#D9F99D">DEPOIS</span>' : '') + '</div>' : '') + (p.vid ? vidTag(p.vid, 1) : '')
      + (Array.isArray(p.imgs) ? p.imgs.filter(function (d) { return /^data:image\/jpeg;base64,/.test(d); }).map(function (d, i) { return '<img src="' + d + '" alt="Foto ' + (i + 2) + '" style="width:100%;border-radius:12px;max-height:60vh;object-fit:cover">'; }).join('') : '')
      + adHtml(p)
      + (p.u ? '<a href="' + es(p.u) + '" target="_blank" rel="noopener noreferrer" class="mur-lk">🔗 ' + es(dom(p.u) || p.u.slice(0, 50)) + '</a>' : '')
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="mur-ch" data-murpa="' + es(p.k) + '" aria-pressed="' + pa.eu + '">👏 ' + (pa.n || '') + '</button>'+ '<button type="button" class="mur-ch" data-murcm="' + es(p.k) + '">💬 ' + (comentarios(p.k).length || 'Comentar') + '</button>'
      + (meu ? '<button type="button" class="mur-ch" data-mured="' + es(p.k) + '">➕ Acrescentar</button>' : '') + (meu || adm() ? '<button type="button" class="mur-ch" data-murdel="' + es(p.k) + '">🗑 Apagar</button>' : '<button type="button" class="mur-ch" data-murden="' + es(p.k) + '">🚩 Denunciar</button>')
      + (window.CONVITE || navigator.share ? '<button type="button" class="mur-ch" data-mursh="' + es(p.k) + '">📤</button>' : '') + (C.extraBt ? (function () { try { return C.extraBt(p) || ''; } catch (_) { return ''; } })() : C.ponte && window.RECEBER_OPCOES ? RECEBER_OPCOES.map(function (op, i) { return op.arq || op.so ? '' : '<button type="button" class="mur-ch" data-murpo="' + i + '|' + es(p.k) + '">' + es(op.t) + '</button>'; }).join('') : '') + '</div>'
      + (C.extra ? (function () { try { return C.extra(p) || ''; } catch (_) { return ''; } })() : '') + '</article>';
  }
  function desenhaFeed() {
    var o = document.getElementById('murfd'); if (!o) return;
    var L = posts('f'), np = Math.max(1, Math.ceil(L.length / PP)); if (PG >= np) PG = np - 1;
    var cx = o.querySelector('.mur-f'), y = cx ? cx.scrollTop : 0;
    var h = '<div class="mur-top"><b style="font-size:19px">' + es(C.ic + ' ' + C.nome) + '</b><button type="button" class="mur-x" data-murfx="murfd">Fechar</button></div>'
      + (C.nota ? '<div class="mur-nota" style="font-size:13px;color:#64748b;line-height:1.3">' + es(C.nota) + '</div>' : '')
      + '<button type="button" class="mur-p" data-murnovo="f" style="min-height:46px">＋ Publicar ' + es(NAF()) + '</button>'
      + '<div id="murls" style="display:grid;gap:10px">' + (L.slice(PG * PP, PG * PP + PP).map(cartao).join('') || '<span class="mur-vz">Nada publicado ainda.</span>') + '</div>'
      + (np > 1 ? '<div style="display:flex;justify-content:center;align-items:center;gap:10px"><button type="button" class="mur-ch" data-murpg="-1"' + (PG ? '' : ' disabled') + ' aria-label="Página anterior">‹</button><span style="font-size:14px">Página ' + (PG + 1) + ' de ' + np + '</span><button type="button" class="mur-ch" data-murpg="1"' + (PG < np - 1 ? '' : ' disabled') + ' aria-label="Próxima página">›</button></div><span style="text-align:center;color:#64748b;font-size:13px">Arraste para o lado ou use as setas</span>' : '');
    if (!cx) { o.innerHTML = folha(h); cx = o.querySelector('.mur-f'); } else cx.innerHTML = h;
    o.__pg = PG; cx.scrollTop = y;
  }
  /* os de 24 horas: tela própria, aberta pelo botão do topo; não mistura com a de publicações que ficam */
  function desenhaSS() {
    var o = document.getElementById('murss'); if (!o) return;
    if (posts('s').length) { o.remove(); return abreSS(); }
    o.innerHTML = '<div style="width:100%;max-width:520px;margin:0 auto;display:grid;grid-template-rows:auto 1fr;background:' + cor() + ';color:#fff">'
      + '<div style="display:flex;justify-content:flex-end;padding:calc(env(safe-area-inset-top) + 10px) 12px 0"><button type="button" class="mur-x" data-murfx="murss" style="background:rgba(0,0,0,.35);color:#fff;border-color:rgba(255,255,255,.5)">Fechar</button></div>'
      + '<div style="display:grid;place-items:center;align-content:center;gap:16px;padding:20px;text-align:center"><span style="font-size:64px">' + es(ICS()) + '</span><b style="font-size:24px">' + es(NS()) + '</b><span style="font-size:16px;opacity:.9">Nada nas últimas 24 horas. Seja o primeiro!</span><button type="button" class="mur-ch" data-murnovo="s" style="background:#fff;color:#111;min-height:52px;padding:0 24px;font-size:17px;font-weight:800">＋ Pôr ' + es(NOS()) + '</button></div></div>';
  }
  function abreSS() {
    var S = posts('s');
    if (S.length) { var vis = vistos(), U = []; S.forEach(function (p) { if (U.indexOf(p.au) < 0) U.push(p.au); });
      var u = U.filter(function (a) { return a !== UID && S.some(function (p) { return p.au === a && !vis[p.k]; }); })[0] || U.filter(function (a) { return a !== UID; })[0] || U[0];
      return abreStory(u); }
    ov('murss', '', 1); desenhaSS();
  }
  function abreFeed() { PG = 0; try { localStorage.setItem('mur_ultf', String(Date.now())); } catch (_) {} ov('murfd', '', 1); desenhaFeed(); }

  /* publicação em tela cheia: desliza para o lado ou para cima e vê as dos outros, com coisas do app no meio */
  var PV = null;
  function pvLista() {
    var all = posts('f'), L = PV.mine ? all : all.filter(function (p) { return p.au !== UID; }), out = [], j = 0, M = PV.M;
    if (!L.length) L = all;
    L.forEach(function (p, i) { out.push({ id: 'p:' + p.k, p: p }); if ((i + 1) % 3 === 0 && j < M.length) { out.push({ id: 'm:' + j, m: M[j], j: j }); j++; } });
    while (j < M.length && j < 3 && out.length < 6) { out.push({ id: 'm:' + j, m: M[j], j: j }); j++; }
    out.push({ id: 'fim', fim: 1 });
    return out;
  }
  function abrePV(k, op) {
    var M = []; try { M = (C.mistura && C.mistura()) || []; } catch (_) { M = []; }
    var dono = String(k || '').split('|')[0];
    PV = { M: M.filter(Boolean), mine: dono === UID, cur: 'p:' + k, dir: 0, volta: (op && op.volta) || '' };
    ov('murpvw', '', 1); desenhaPV();
  }
  function mxCard(m, j) {
    if (m.ad) return '<article class="mur-card mur-mx"><span class="mur-mxr">📢 Patrocinado</span>' + m.ad + '</article>';
    return '<article class="mur-card mur-mx"><span class="mur-mxr">' + es(m.rot || (C.ic + ' No ' + C.nome)) + '</span>'
      + (m.img ? '<img src="' + es(m.img) + '" alt="" style="width:100%;border-radius:12px;max-height:44vh;object-fit:cover">' : '')
      + '<b style="font-size:19px;line-height:1.25;display:flex;gap:8px;align-items:flex-start">' + (m.ic ? '<span aria-hidden="true">' + es(m.ic) + '</span>' : '') + '<span>' + es(m.t) + '</span></b>'
      + (m.x ? '<span style="color:#475569;white-space:pre-wrap;overflow-wrap:anywhere">' + es(m.x) + '</span>' : '')
      + (m.at ? '<button type="button" class="mur-p" data-murmx="' + j + '" style="min-height:46px;justify-self:start;padding:0 18px">' + es(m.bt || 'Abrir') + ' ›</button>' : '') + '</article>';
  }
  function desenhaPV() {
    var o = document.getElementById('murpvw'); if (!o || !PV) return;
    var L = pvLista(), i = -1; for (var a = 0; a < L.length; a++) if (L[a].id === PV.cur) { i = a; break; }
    if (i < 0) i = Math.min(Math.max(0, PV.i || 0), L.length - 1);
    PV.i = i; PV.cur = L[i].id; var it = L[i], n = L.length - 1;
    var corpo = it.fim ? '<div class="mur-card" style="text-align:center;gap:12px;justify-items:center"><b style="font-size:20px">Você viu tudo 👏</b><span style="color:#475569">Que tal deixar a sua também?</span><button type="button" class="mur-p" data-murnovo="f" style="min-height:48px;padding:0 20px">＋ Publicar</button><button type="button" class="mur-l" data-murfeed="1" style="min-height:44px">Ver tudo ›</button></div>'
      : it.m ? mxCard(it.m, it.j) : cartao(it.p);
    o.innerHTML = '<div class="mur-pv">'
      + '<div class="mur-pvt"><b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + es(C.ic + ' ' + C.nome) + '</b><span style="color:#64748b;font-size:13px;flex:none">' + (it.fim ? n + ' de ' + n : (i + 1) + ' de ' + n) + '</span><button type="button" class="mur-x" data-murfx="murpvw">' + es(PV.volta || 'Fechar') + '</button></div>'
      + '<div id="murpvc" class="mur-pvc' + (PV.dir ? ' mur-pvin' + (PV.dir > 0 ? 'd' : 'e') : '') + '">' + corpo + '</div>'
      + '<div class="mur-pvb"><button type="button" class="mur-ch" data-murpvn="-1"' + (i ? '' : ' disabled') + ' aria-label="Anterior" style="min-width:64px;min-height:46px;font-size:20px">‹</button><span style="flex:1;text-align:center;color:#64748b;font-size:13px">Deslize para o lado ou para cima</span><button type="button" class="mur-ch" data-murpvn="1"' + (i < n ? '' : ' disabled') + ' aria-label="Próxima" style="min-width:64px;min-height:46px;font-size:20px">›</button></div></div>';
    PV.dir = 0;
  }
  function pvPassa(d) { if (!PV) return; var L = pvLista(), i = PV.i + d; if (i < 0 || i >= L.length) return; PV.cur = L[i].id; PV.i = i; PV.dir = d; desenhaPV(); }
  function pvAbreMx(j) {
    var m = PV && PV.M[j]; if (!m || !m.at) return;
    var w = document.getElementById('murpvw'); if (w) w.remove(); PV = null; mostra();
    if (typeof m.at === 'function') { try { m.at(); } catch (_) {} return; }
    var b = document.createElement('button'); b.type = 'button'; b.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px';
    Object.keys(m.at).forEach(function (k) { b.dataset[k] = m.at[k]; });
    (document.querySelector('main') || document.body).appendChild(b);
    try { b.click(); } catch (_) {} setTimeout(function () { b.remove(); }, 50);
  }

  /* stories: tela cheia */
  var SV = null;
  function abreStory(u) {
    var S = posts('s'), por = {}, ord = [];
    S.forEach(function (p) { if (!por[p.au]) { por[p.au] = []; ord.push(p.au); } por[p.au].push(p); });
    ord.forEach(function (k) { por[k].sort(function (a, b) { return a.at - b.at; }); });
    SV = { ord: ord, por: por, a: Math.max(0, ord.indexOf(u)), i: 0 };
    var vis = vistos(), L = por[ord[SV.a]] || []; for (var i = 0; i < L.length; i++) { if (!vis[L[i].k]) { SV.i = i; break; } }
    ov('murst', '', 1); desenhaStory();
  }
  function desenhaStory() {
    var o = document.getElementById('murst'); if (!o || !SV) return; clearTimeout(SV.t);
    var L = SV.por[SV.ord[SV.a]]; if (!L) { o.remove(); return; } var p = L[SV.i];
    var vis = vistos(); vis[p.k] = 1; try { localStorage.setItem('mur_vis', JSON.stringify(vis)); } catch (_) {}
    var pa = palmas(p.k), meu = p.au === UID;
    o.innerHTML = '<div style="position:relative;width:100%;max-width:520px;margin:0 auto;display:grid;grid-template-rows:auto 1fr auto;background:' + ((p.img || p.vid) ? '#000' : es(p.bg || cor())) + ';color:#fff">'
      + '<div style="padding:10px 12px calc(6px);display:grid;gap:8px;z-index:2"><div style="display:flex;gap:4px">' + L.map(function (_, i) { return '<span style="flex:1;height:3px;border-radius:2px;overflow:hidden;background:' + (i < SV.i ? '#fff' : 'rgba(255,255,255,.35)') + '">' + (i === SV.i ? '<i id="murpb" style="display:block;height:100%;width:0;background:#fff"></i>' : '') + '</span>'; }).join('') + '</div>'
      + '<div style="display:flex;align-items:center;gap:8px"><b style="flex:1">' + es(meu ? 'Você' : p.nick) + ' <span style="font-weight:400;opacity:.8">· ' + ago(p.at) + (p.ed ? ' · ✏️ editado' : '') + '</span></b><button type="button" class="mur-x" data-murnovo="s" aria-label="Pôr ' + es(NOS()) + '" style="background:rgba(0,0,0,.35);color:#fff;border-color:rgba(255,255,255,.5);min-width:48px">＋</button><button type="button" class="mur-x" id="murpp" data-murpp="1" aria-label="Pausar" style="background:rgba(0,0,0,.35);color:#fff;border-color:rgba(255,255,255,.5);min-width:48px">⏸</button><button type="button" class="mur-x" data-murfx="murst" style="background:rgba(0,0,0,.35);color:#fff;border-color:rgba(255,255,255,.5)">Fechar</button></div></div>'
      + '<div id="murmid" style="position:relative;display:grid;place-items:safe center;align-content:safe center;padding:14px;overflow-x:hidden;overflow-y:auto;min-height:0;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none"><span id="murpz" hidden style="position:absolute;top:8px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.55);color:#fff;border-radius:999px;padding:4px 12px;font:700 14px system-ui;z-index:3">⏸ Pausado</span>' + (p.vid && vidOk(p.vid) ? '<video src="' + es(vidOk(p.vid)) + '" autoplay playsinline controls style="width:100%;max-height:62vh;border-radius:12px;background:#000"></video>' : '') + (p.img ? '<img src="' + p.img + '" alt="' + es(NS()) + ' de ' + es(p.nick) + '" style="max-width:100%;max-height:70vh;border-radius:10px">' : '')
      + (p.x ? '<p style="margin:' + (p.img ? '10px 0 0' : '0') + ';font:' + (p.x.length > 500 ? '600' : '800') + ' ' + (p.img ? '18px' : (p.x.length > 500 ? '16px' : p.x.length > 120 ? '20px' : '26px')) + '/1.35 system-ui;text-align:' + (p.x.length > 500 ? 'left' : 'center') + ';max-height:' + (p.img ? '30vh' : '62vh') + ';overflow-y:auto;white-space:pre-wrap;overflow-wrap:anywhere;text-shadow:0 1px 3px rgba(0,0,0,.4)">' + es(p.x) + '</p>' : '')
      + (p.mu ? '<a href="' + es(p.mu) + '" target="_blank" rel="noopener" style="position:relative;z-index:3;align-self:center;background:rgba(0,0,0,.55);color:#fff;border-radius:20px;padding:8px 14px;text-decoration:none;font:700 15px system-ui">🎵 Ouvir a música</a>' : '') + adHtml(p, 1)
      + '<button type="button" data-mursv="-1" aria-label="Anterior" style="position:absolute;left:0;top:0;bottom:0;width:30%;background:transparent;border:0"></button><button type="button" data-mursv="1" aria-label="Próximo" style="position:absolute;right:0;top:0;bottom:0;width:30%;background:transparent;border:0"></button></div>'
      + '<div style="padding:10px 12px calc(14px + env(safe-area-inset-bottom));display:flex;gap:8px;flex-wrap:wrap;justify-content:center;z-index:2">' + (p.u ? '<a href="' + es(p.u) + '" target="_blank" rel="noopener noreferrer" class="mur-ch" style="background:#fff;color:#111">🔗 ' + es(dom(p.u) || 'Abrir link') + '</a>' : '')
      + '<button type="button" class="mur-ch" data-murpa="' + es(p.k) + '" aria-pressed="' + pa.eu + '" style="background:#fff;color:#111">👏 ' + (pa.n || '') + '</button>'
      + (meu ? '<button type="button" class="mur-ch" data-mured="' + es(p.k) + '" style="background:#fff;color:#111">➕ Acrescentar</button>' : '') + (meu || adm() ? '<button type="button" class="mur-ch" data-murdel="' + es(p.k) + '" style="background:#fff;color:#111">🗑 Apagar</button>' : '<button type="button" class="mur-ch" data-murden="' + es(p.k) + '" style="background:#fff;color:#111">🚩</button>') + '</div></div>';
    var n = String(p.x || '').length; SV.rest = SV.dur = p.vid ? 32000 : p.img ? Math.min(18000, 7000 + n * 55) : Math.min(22000, 6000 + n * 70); SV.pz = false; SV.seg = false; corre();
  }
  /* tempo do story: pausa segurando o dedo ou no botão ⏸ */
  function corre() { if (!SV || SV.pz || SV.seg) return pinta(); clearTimeout(SV.t); SV.t0 = Date.now(); SV.t = setTimeout(function () { passa(1); }, SV.rest);
    var b = document.getElementById('murpb'); if (b) { b.style.transition = 'none'; b.style.width = ((1 - SV.rest / SV.dur) * 100) + '%'; void b.offsetWidth; b.style.transition = 'width ' + SV.rest + 'ms linear'; b.style.width = '100%'; } pinta(); }
  function para() { if (!SV) return; if (SV.t0) { SV.rest = Math.max(300, SV.rest - (Date.now() - SV.t0)); SV.t0 = 0; } clearTimeout(SV.t);
    var b = document.getElementById('murpb'); if (b) { b.style.transition = 'none'; b.style.width = ((1 - SV.rest / SV.dur) * 100) + '%'; } pinta(); }
  function pinta() { var bt = document.getElementById('murpp'), z = document.getElementById('murpz'); if (!SV) return; if (bt) { bt.textContent = SV.pz ? '▶' : '⏸'; bt.setAttribute('aria-label', SV.pz ? 'Continuar' : 'Pausar'); } if (z) z.hidden = !SV.pz; }
  var HD = null, LONGO = false;
  document.addEventListener('pointerdown', function (e) { if (!SV || !e.target.closest || !e.target.closest('#murmid') || e.target.closest('a')) return; LONGO = false; clearTimeout(HD); HD = setTimeout(function () { LONGO = true; }, 250); SV.seg = true; para(); });
  var solta = function () { clearTimeout(HD); if (!SV || !SV.seg) return; SV.seg = false; corre(); };
  document.addEventListener('pointerup', solta); document.addEventListener('pointercancel', solta);
  document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('#murst')) e.preventDefault(); });
  function passa(d) { if (!SV) return; clearTimeout(SV.t); SV.t0 = 0; var L = SV.por[SV.ord[SV.a]] || []; SV.i += d;
    if (SV.i >= L.length) { SV.a++; SV.i = 0; } else if (SV.i < 0) { SV.a--; SV.i = 0; if (SV.a < 0) { SV.a = 0; } }
    if (SV.a >= SV.ord.length) { clearTimeout(SV.t); var o = document.getElementById('murst'); if (o) o.remove(); SV = null; mostra(); return; }
    desenhaStory(); }

  /* ---------- vídeo: guardado no depósito do servidor; aqui só o endereço ---------- */
  function vidOk(v) { v = String(v || ''); var b = String(window.IA_URL || '').replace(/\/$/, ''); return b && v.indexOf(b + '/vid/') === 0 && /^[\w:\/.~-]+$/.test(v) ? v : ''; }
  function vidTag(v, grande) { v = vidOk(v); if (!v) return ''; return grande ? '<video src="' + es(v) + '" controls playsinline preload="metadata" style="width:100%;max-height:60vh;border-radius:12px;background:#000"></video>' : '<span style="position:relative;display:block"><video src="' + es(v) + '#t=0.5" muted playsinline preload="metadata" style="width:100%;height:118px;object-fit:cover;border-radius:10px;background:#000"></video><span style="position:absolute;inset:0;display:grid;place-items:center;font-size:30px;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.6)">▶</span></span>'; }
  async function sobeVid(f) {
    if (!f || !/^video\//.test(f.type || '')) return tst('Escolha um arquivo de vídeo.');
    if (f.size > 20 * 1024 * 1024) return tst('Vídeo grande demais (máximo 20 MB, uns 30 segundos). Grave um mais curto.');
    F.vidUp = 1; desenhaForm();
    try { var a = await claude.use('assets'); var r = a && await a.upload(f); if (!r || !vidOk(r.url)) throw 0; F.vid = r.url; tst('Vídeo pronto. Ele aparece quando você publicar.'); }
    catch (e) { tst(e && /cheio/.test(String(e.code || e.message || '')) ? 'O espaço de vídeos está cheio no momento. Publique com foto.' : 'Não consegui enviar o vídeo agora. Tente de novo.'); }
    F.vidUp = 0; if (F) desenhaForm();
  }
  /* ---------- publicar ---------- */
  function form(pre) {
    if (!lg()) { tst('Entre na sua conta pelo 👤 no topo para publicar.'); try { IA_AUTH.entrar && IA_AUTH.entrar('Entre para publicar em ' + C.nome + '.'); } catch (_) {} return; }
    var vf = pre && pre.vidFile; F = Object.assign({ tp: 'f', x: '', u: '', img: '', vid: '', bg: cor() }, pre || {}); delete F.vidFile; desenhaForm(); if (vf) sobeVid(vf);
  }
  function desenhaForm() {
    var ch = function (v, t) { return '<button type="button" class="mur-ch" data-murtp="' + v + '" aria-pressed="' + (F.tp === v) + '">' + t + '</button>'; };
    var o = ov('murfm', folha('<div class="mur-top"><b style="font-size:19px">' + (F.edId ? '✏️ Editar publicação' : 'Publicar em ' + es(C.nome)) + '</b><button type="button" class="mur-x" data-murfx="murfm">Fechar</button></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + ch('f', es(C.ic) + ' ' + es(C.nome) + ' (fica)') + ch('s', es(ICS()) + ' ' + es(NS()) + ' (some em 24 h)') + '</div>'
      + (C.dica ? '<span style="background:#F1F5F9;border-radius:12px;padding:8px 12px;font-size:14px;color:#334155">' + es(C.dica) + '</span>' : '')
      + (F.tp === 'f' ? '<label style="display:grid;gap:4px;font-weight:700">📰 Título (opcional, como uma manchete)<input id="murti" maxlength="120" value="' + es(F.ti || '') + '" placeholder="Ex.: Prefeitura anuncia nova linha de ônibus" style="min-height:46px;border-radius:12px;border:1px solid #cbd5e1;padding:0 10px;font:700 16px system-ui"></label>' : '')
      + '<label style="display:grid;gap:4px;font-weight:700">O que você quer contar?<textarea id="murx" rows="6" maxlength="4000" placeholder="Escreva aqui…" style="font:inherit;border-radius:12px;border:1px solid #cbd5e1;padding:10px">' + es(F.x) + '</textarea></label>'
      + '<label style="display:grid;gap:4px;font-weight:700">Link (opcional)<input id="muru" type="url" inputmode="url" value="' + es(F.u) + '" placeholder="https://" style="min-height:44px;border-radius:12px;border:1px solid #cbd5e1;padding:0 10px;font:inherit"></label>'
      + '<details' + (F.mu ? ' open' : '') + ' style="border:1px solid #e2e8f0;border-radius:12px;padding:6px 10px"><summary style="cursor:pointer;min-height:38px;display:flex;align-items:center;font-weight:700">🎵 Pôr uma música (opcional)</summary><span style="font-size:13px;color:#64748b">Cole o link da música no YouTube, Spotify, Deezer ou outro. Quem vê a publicação toca para ouvir.</span><input id="murmu" type="url" inputmode="url" value="' + es(F.mu || '') + '" placeholder="https://youtube.com/... ou https://open.spotify.com/..." style="min-height:44px;border-radius:12px;border:1px solid #cbd5e1;padding:0 10px;font:inherit;width:100%;box-sizing:border-box;margin-top:6px"></details>'
      + (C.antesDepois ? '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button type="button" class="mur-ch" data-murfoto2="1">📷 ' + (F.img2 ? 'Trocar a foto do ANTES' : 'Foto do ANTES (opcional)') + '</button>' + (F.img2 ? '<img src="' + F.img2 + '" alt="Foto do antes" style="width:56px;height:56px;object-fit:cover;border-radius:10px"><button type="button" class="mur-ch" data-murfoto2x="1">Tirar</button>' : '') + '</div>' : '')
      + (C.equipe && adm() ? '<label style="display:flex;gap:8px;align-items:center;font-weight:700"><input type="checkbox" id="mureq"' + (F.eq ? ' checked' : '') + ' style="width:22px;height:22px"> Publicar como ' + es(C.equipe) + '</label>' : '')
      + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button type="button" class="mur-ch" data-murfoto="1">📷 ' + (F.img ? (C.antesDepois ? 'Trocar a foto do DEPOIS' : 'Trocar a foto') : (C.antesDepois ? 'Foto do DEPOIS (ou do serviço)' : 'Pôr uma foto (opcional)')) + '</button>' + (F.img ? '<img src="' + F.img + '" alt="Foto escolhida" style="width:56px;height:56px;object-fit:cover;border-radius:10px"><button type="button" class="mur-ch" data-murfotox="1">Tirar foto</button>' : '') + '</div>'
      + (F.img && F.tp === 'f' && !C.antesDepois ? '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' + (F.imgs || []).map(function (d, i) { return '<span style="position:relative"><img src="' + d + '" alt="Foto extra ' + (i + 1) + '" style="width:56px;height:56px;object-fit:cover;border-radius:10px"><button type="button" data-murimx="' + i + '" aria-label="Tirar esta foto" style="position:absolute;top:-6px;right:-6px;width:24px;height:24px;border-radius:50%;border:0;background:#0f172a;color:#fff;cursor:pointer">✕</button></span>'; }).join('') + ((F.imgs || []).length < 3 ? '<button type="button" class="mur-ch" data-murmais="1">➕ Mais fotos (até 3)</button>' : '') + '</div>' : '')
      + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' + (F.vidUp ? '<span class="mur-ch" style="opacity:.8">⏳ Enviando o vídeo…</span>' : '<button type="button" class="mur-ch" data-murvid="1">🎬 ' + (F.vid ? 'Trocar o vídeo' : 'Pôr um vídeo curto (opcional)') + '</button>' + (F.vid ? '<span style="font-weight:700;color:#15803D">✓ Vídeo pronto</span><button type="button" class="mur-ch" data-murvidx="1">Tirar vídeo</button>' : '')) + '</div>'
      + (F.tp === 's' && !F.img ? '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span style="font-weight:700">Cor do fundo</span>' + CORES.map(function (c) { return '<button type="button" data-murbg="' + c + '" aria-label="Cor ' + c + '" aria-pressed="' + (F.bg === c) + '" style="width:34px;height:34px;border-radius:50%;border:3px solid ' + (F.bg === c ? '#111' : '#fff') + ';background:' + c + ';box-shadow:0 0 0 1px #cbd5e1"></button>'; }).join('') + '</div>' : '')
      + '<span style="color:#64748b;font-size:13px">Publicação aberta para todos no app. Respeito sempre: conteúdo ofensivo é denunciado e some.</span>'
      + '<button type="button" class="mur-p" data-murok="1" style="min-height:50px;font-size:17px">Publicar</button>'));
    o.addEventListener('input', function (e) { if (e.target.id === 'murmu') F.mu = e.target.value; if (e.target.id === 'murti') F.ti = e.target.value; if (e.target.id === 'murx') F.x = e.target.value; if (e.target.id === 'muru') F.u = e.target.value; });
  }
  function reduz(f) { return new Promise(function (ok) { var u = URL.createObjectURL(f), im = new Image(); im.onload = function () { var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, 900 / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k); var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); URL.revokeObjectURL(u); var q = .78, d = c.toDataURL('image/jpeg', q); while (d.length > 160000 && q > .35) { q -= .1; d = c.toDataURL('image/jpeg', q); } ok(d.length <= 200000 ? d : ''); }; im.onerror = function () { URL.revokeObjectURL(u); ok(''); }; im.src = u; }); }
  var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none';
  var inpv = document.createElement('input'); inpv.type = 'file'; inpv.accept = 'video/*'; inpv.style.display = 'none';
  inpv.addEventListener('change', function () { var f = inpv.files && inpv.files[0]; inpv.value = ''; if (f && F) sobeVid(f); });
  var inp2 = document.createElement('input'); inp2.type = 'file'; inp2.accept = 'image/*'; inp2.style.display = 'none';
  inp2.addEventListener('change', async function () { var f = inp2.files && inp2.files[0]; inp2.value = ''; if (!f || !F) return; tst('Preparando a foto…'); var d = await reduz(f); if (!d) return tst('Não consegui usar essa foto.'); F.img2 = d; desenhaForm(); });
  inp.addEventListener('change', async function () { var f = inp.files && inp.files[0]; inp.value = ''; if (!f || !F) return; tst('Preparando a foto…'); var d = await reduz(f); if (!d) return tst('Não consegui usar essa foto.'); F.img = d; desenhaForm(); });
  var inp3 = document.createElement('input'); inp3.type = 'file'; inp3.accept = 'image/*'; inp3.multiple = true; inp3.style.display = 'none';
  function reduzP(f) { return new Promise(function (ok) { var u = URL.createObjectURL(f), im = new Image(); im.onload = function () { var k = Math.min(1, 720 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); URL.revokeObjectURL(u); var q = .7, d = c.toDataURL('image/jpeg', q); while (d.length > 90000 && q > .3) { q -= .1; d = c.toDataURL('image/jpeg', q); } ok(d.length <= 120000 ? d : null); }; im.onerror = function () { URL.revokeObjectURL(u); ok(null); }; im.src = u; }); }
  inp3.addEventListener('change', async function () { var fs = [].slice.call(inp3.files || []); inp3.value = ''; if (!fs.length || !F) return; F.imgs = F.imgs || []; tst('Preparando as fotos…'); for (var i = 0; i < fs.length && F.imgs.length < 3; i++) { var d = await reduzP(fs[i]); if (d) F.imgs.push(d); } desenhaForm(); });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-murmais],[data-murimx]'); if (!b || !F) return; e.preventDefault(); e.stopPropagation(); if (b.dataset.murmais) { if (!inp3.isConnected) document.body.appendChild(inp3); return inp3.click(); } F.imgs.splice(+b.dataset.murimx, 1); desenhaForm(); }, true);
  async function publica() { var tc = null;
    var x = String(F.x || '').trim().slice(0, 4000), u = linkOk(F.u);
    if (F.u && !u) return tst('O link precisa começar com https://');
    if (F.vidUp) return tst('Espere o vídeo terminar de enviar.');
    if (!x && !u && !F.img && !F.vid && !String(F.ti || '').trim()) return tst('Escreva algo, ponha uma foto, um vídeo ou um link.');
    if ((x || F.ti) && window.TOM_LOCAL) { tc = window.TOM_LOCAL((F.ti ? F.ti + ' ' : '') + x); if (tc.n && window.TOM_AVISO) window.TOM_AVISO(tc.m); }
    if (!DB || !UID) { ON = 0; await liga(); if (!DB || !UID) return tst('Entre na sua conta para publicar.'); }
    var now = Date.now(), p = { id: F.edId || ('m' + now.toString(36) + Math.random().toString(36).slice(2, 5)), tp: F.tp, at: F.edAt || now }; if (F.edId) p.ed = now; var mu = linkOk(F.mu); if (F.mu && !mu) return tst('O link da música precisa começar com https://'); if (mu) p.mu = mu;
    if (x) p.x = x; var ti = String(F.ti || '').trim().slice(0, 120); if (ti && F.tp === 'f') p.ti = ti; if (F.img && F.tp === 'f' && Array.isArray(F.imgs) && F.imgs.length) p.imgs = F.imgs.slice(0, 3); if (tc && tc.n) p.tn = tc.n; if (u) p.u = u; if (F.img) p.img = F.img; if (F.img2 && F.img) p.img2 = F.img2; else if (F.img2) p.img = F.img2; var eqb = document.getElementById('mureq'); if (C.equipe && adm() && eqb && eqb.checked) p.eq = 1; if (vidOk(F.vid)) p.vid = F.vid; if (F.tp === 's') { p.exp = (F.edId && F.edExp) ? F.edExp : now + 864e5; if (!F.img && !p.vid) p.bg = F.bg; } if (F.edId && F.eq) p.eq = 1;
    try {
      var ref = DB.collection('mur').doc(UID), g = await ref.get(), o = (g.exists && g.data()) || {};
      var L0 = (o.items || []).filter(function (i) { return i.tp === 'f' || (i.exp || 0) > now; }), ix = F.edId ? L0.findIndex(function (i) { return i.id === F.edId; }) : -1; var L = ix >= 0 ? (L0[ix] = p, L0) : L0.concat([p]).slice(-24);
      /* o documento tem limite de tamanho: fotos antigas saem primeiro, o texto fica */
      var tam = function () { return JSON.stringify(L).length; }; for (var i = 0; i < L.length - 1 && tam() > 850000; i++) { if (L[i].imgs) delete L[i].imgs; if (L[i].img2) delete L[i].img2; if (L[i].img) { delete L[i].img; L[i].x = (L[i].x || '') + (L[i].x ? ' ' : '') + '(foto antiga removida)'; } }
      o = comTid({ nick: nick(), items: L }); await ref.set(o); MU[UID] = o;
    } catch (e) { return tst('Não consegui publicar agora. Confira a internet e tente de novo.'); }
    var fm = document.getElementById('murfm'); if (fm) fm.remove(); tst(F.edId ? '✏️ Publicação editada.' : F.tp === 's' ? ICS() + ' Publicado ' + NOS() + '! Some em 24 horas.' : C.ic + ' Publicado ' + NAF() + '.'); F = null; mostra(); if (document.getElementById('murfd')) desenhaFeed(); if (document.getElementById('murss')) desenhaSS();
  }
  async function meuDoc(col, mud) { if (!DB || !UID) { ON = 0; await liga(); } if (!DB || !UID) { tst('Entre na sua conta pelo 👤 no topo.'); return false; } try { var ref = DB.collection(col).doc(UID), g = await ref.get(), o = (g.exists && g.data()) || {}; o.items = mud(o.items || []).slice(-300); o.nick = nick(); await ref.set(o); return o; } catch (_) { tst('Não consegui agora. Tente de novo.'); return false; } }
  async function aplaude(k) { var o = await meuDoc('murp', function (L) { return L.some(function (i) { return i.k === k; }) ? L.filter(function (i) { return i.k !== k; }) : L.concat([{ k: k, at: Date.now() }]); }); if (o) MP[UID] = o; mostra(); if (document.getElementById('murfd')) desenhaFeed(); if (document.getElementById('murst')) desenhaStory(); if (document.getElementById('murpvw')) desenhaPV(); if (document.getElementById('murss')) desenhaSS(); }
  async function denuncia(k) { if (!confirm('Denunciar esta publicação como ofensiva ou falsa? Ela some para você na hora e, com mais denúncias, some para todos.')) return; var a = adm(); var o = await meuDoc('murd', function (L) { return L.filter(function (i) { return i.k !== k; }).concat([Object.assign({ k: k, at: Date.now() }, a ? { a: 1 } : {})]); }); if (o) { MD[UID] = o; tst('Obrigado. A publicação foi denunciada.'); } var s = document.getElementById('murst'); if (s) { s.remove(); SV = null; } mostra(); if (document.getElementById('murfd')) desenhaFeed(); }
  function adHtml(p, esc) { var A = Array.isArray(p.ad) ? p.ad : []; if (!A.length) return ''; return A.map(function (a) { return '<div style="border-left:4px solid #f59e0b;background:' + (esc ? 'rgba(0,0,0,.5)' : '#fffbeb') + ';color:' + (esc ? '#fff' : '#0f172a') + ';border-radius:10px;padding:8px 10px;display:grid;gap:4px;position:relative;z-index:3;text-align:left"><small style="font-weight:700;opacity:.85">➕ Acrescentado depois da publicação · ' + ago(a.at) + '</small>' + (a.x ? '<span style="white-space:pre-wrap;overflow-wrap:anywhere">' + es(a.x) + '</span>' : '') + (a.mu ? '<a href="' + es(a.mu) + '" target="_blank" rel="noopener" style="color:inherit;font-weight:700">🎵 Ouvir a música · ' + es(dom(a.mu) || 'link') + '</a>' : '') + '</div>'; }).join(''); }
  function edita(k) { var pr = k.split('|'); if (pr[0] !== UID) return; var it = ((MU[UID] || {}).items || []).find(function (i) { return i.id === pr[1]; }); if (!it) return tst('Não achei esta publicação.'); if ((it.ad || []).length >= 5) return tst('Esta publicação já tem 5 acréscimos, o máximo.'); if (SV) clearTimeout(SV.t); var o0 = document.getElementById('muradd'); if (o0) o0.remove(); var o = document.createElement('div'); o.id = 'muradd'; o.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:rgba(15,23,42,.55);display:flex;align-items:flex-end;justify-content:center';
    o.innerHTML = '<div style="background:#fff;color:#0f172a;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom));display:grid;gap:10px;box-sizing:border-box"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:18px">➕ Acrescentar à publicação</b><button type="button" data-adx style="min-height:40px;border:0;border-radius:20px;padding:0 14px;background:#e2e8f0;font:700 15px system-ui">Fechar</button></div><span style="font-size:14px;color:#64748b">O que você já publicou continua igual. O acréscimo aparece embaixo, com o aviso “Acrescentado depois da publicação”.</span><label style="display:grid;gap:4px;font-weight:700">O que quer acrescentar<textarea id="muradx" rows="4" maxlength="1500" placeholder="Ex.: esqueci de dizer que…" style="font:inherit;border-radius:12px;border:1px solid #cbd5e1;padding:10px"></textarea></label><label style="display:grid;gap:4px;font-weight:700">🎵 Música (opcional)<input id="muradm" type="url" inputmode="url" placeholder="Link do YouTube, Spotify, Deezer…" style="min-height:44px;border-radius:12px;border:1px solid #cbd5e1;padding:0 10px;font:inherit"></label><button type="button" data-adok style="min-height:48px;border:0;border-radius:14px;background:#0f766e;color:#fff;font:800 17px system-ui">Acrescentar</button></div>';
    document.body.appendChild(o);
    o.addEventListener('click', async function (e) { if (e.target === o || e.target.closest('[data-adx]')) { o.remove(); if (document.getElementById('murst')) desenhaStory(); return; } if (!e.target.closest('[data-adok]')) return; var x = String(document.getElementById('muradx').value || '').trim().slice(0, 1500), m0 = String(document.getElementById('muradm').value || '').trim(), mu = linkOk(m0); if (m0 && !mu) return tst('O link da música precisa começar com https://'); if (!x && !mu) return tst('Escreva algo ou cole o link da música.'); if (x && window.TOM_LOCAL) { var tc = window.TOM_LOCAL(x); if (tc.n && window.TOM_AVISO) window.TOM_AVISO(tc.m); }
      try { var ref = DB.collection('mur').doc(UID), g = await ref.get(), d = (g.exists && g.data()) || {}, L = d.items || [], q = L.find(function (i) { return i.id === pr[1]; }); if (!q) return tst('Esta publicação não existe mais.'); var a = { at: Date.now() }; if (x) a.x = x; if (mu) a.mu = mu; q.ad = (q.ad || []).concat([a]).slice(0, 5); d.items = L; d.nick = nick(); await ref.set(d); MU[UID] = d; if (SV && SV.por && SV.por[UID]) SV.por[UID].forEach(function (z) { if (z.id === q.id) z.ad = q.ad; }); } catch (_) { return tst('Não consegui agora. Confira a internet e tente de novo.'); }
      o.remove(); tst('➕ Acrescentado à publicação.'); mostra(); if (document.getElementById('murfd')) desenhaFeed(); if (document.getElementById('murst')) desenhaStory(); if (document.getElementById('murpvw')) desenhaPV(); });
    setTimeout(function () { var t = document.getElementById('muradx'); if (t) t.focus(); }, 50); }
  async function apaga(k) { var pr = k.split('|'); if (pr[0] !== UID) { if (adm()) return denuncia(k); return; } if (!confirm('Apagar esta publicação?')) return; try { var ref = DB.collection('mur').doc(UID), g = await ref.get(), o = (g.exists && g.data()) || {}; o.items = (o.items || []).filter(function (i) { return i.id !== pr[1]; }); await ref.set(o); MU[UID] = o; tst('Apagada.'); } catch (_) { return tst('Não consegui apagar agora.'); } var s = document.getElementById('murst'); if (s) { s.remove(); SV = null; } mostra(); if (document.getElementById('murfd')) desenhaFeed(); }
  async function compartilha(k) { var pr = k.split('|'), p = ((MU[pr[0]] || {}).items || []).filter(function (i) { return i.id === pr[1]; })[0]; if (!p) return; var tx = (MU[pr[0]].nick || 'Alguém') + ' em ' + C.nome + ': ' + (p.x || '') + (p.u ? '\n' + p.u : '') + '\nVeja no app: ' + location.origin + location.pathname; try { if (navigator.share) { await navigator.share({ text: tx }); return; } } catch (_) { return; } location.href = 'https://wa.me/?text=' + encodeURIComponent(tx); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-murnovo],[data-murfeed],[data-murcm],[data-murcok],[data-murcdel],[data-murss],[data-murver],[data-murfx],[data-murtp],[data-murbg],[data-murfoto],[data-murfoto2],[data-murfoto2x],[data-murvid],[data-murvidx],[data-murfotox],[data-murok],[data-murpa],[data-murden],[data-murdel],[data-mured],[data-murpg],[data-mursv],[data-mursh],[data-murpp],[data-murpo],[data-murpv],[data-murpvn],[data-murmx]');
    if (!b) return; e.preventDefault(); e.stopPropagation(); var d = b.dataset;
    if ((d.murnovo || d.murfeed || d.murpo) && document.getElementById('murpvw')) { document.getElementById('murpvw').remove(); PV = null; }
    if (d.murnovo) { var st0 = document.getElementById('murst'); if (st0) { if (SV) clearTimeout(SV.t); SV = null; st0.remove(); } return form({ tp: d.murnovo }); }
    if (d.murss) return abreSS();
    if (d.murfeed) { var ss = document.getElementById('murss'); if (ss) ss.remove(); return abreFeed(); }
    if (d.murver) return abreStory(d.murver);
    if (d.murfx) { var x = document.getElementById(d.murfx); if (x) x.remove(); if (d.murfx === 'murst' && SV) { clearTimeout(SV.t); SV = null; } if (d.murfx === 'murpvw') PV = null; mostra(); return; }
    if (d.murtp) { F.tp = d.murtp; return desenhaForm(); }
    if (d.murbg) { F.bg = d.murbg; return desenhaForm(); }
    if (d.murfoto) { if (!inp.isConnected) document.body.appendChild(inp); inp.click(); return; }
    if (d.murfotox) { F.img = ''; return desenhaForm(); }
    if (d.murfoto2) { if (!inp2.isConnected) document.body.appendChild(inp2); inp2.click(); return; }
    if (d.murfoto2x) { F.img2 = ''; return desenhaForm(); }
    if (d.murvid) { if (!inpv.isConnected) document.body.appendChild(inpv); inpv.click(); return; }
    if (d.murvidx) { F.vid = ''; return desenhaForm(); }
    if (d.murok) return publica();
    if (d.murcm) return abreCom(d.murcm);
    if (d.murcok) return comenta();
    if (d.murcdel) return apagaCom(d.murcdel);
    if (d.murpa) return aplaude(d.murpa);
    if (d.murden) return denuncia(d.murden);
    if (d.murdel) return apaga(d.murdel);
    if (d.mured) return edita(d.mured);
    if (d.mursh) return compartilha(d.mursh);
    if (d.murpg) { PG = Math.max(0, PG + (+d.murpg)); desenhaFeed(); var c = document.querySelector('#murfd .mur-f'); if (c) c.scrollTop = 0; return; }
    if (d.murpvn) return pvPassa(+d.murpvn);
    if (d.murmx) return pvAbreMx(+d.murmx);
    if (d.murpv) { window.MURAL.ver(d.murpv); return; }
    if (d.murpo) { var ix = d.murpo.indexOf('|'), op = (window.RECEBER_OPCOES || [])[+d.murpo.slice(0, ix)], kk = d.murpo.slice(ix + 1), pp = posts('f').filter(function (z) { return z.k === kk; })[0]; if (!op || !pp) return;
      ['murfd', 'murst'].forEach(function (i) { var x = document.getElementById(i); if (x) x.remove(); }); SV = null; mostra();
      var tx = String(pp.x || '').trim(), l1 = tx.split('\n')[0].slice(0, 120); try { op.f({ t: l1, x: tx.slice(l1.length).trim(), u: pp.u || '', img: pp.img || '' }); } catch (_) {} return; }
    if (d.murpp) { if (!SV) return; SV.pz = !SV.pz; if (SV.pz) para(); else corre(); return; }
    if (d.mursv) { if (LONGO) { LONGO = false; return; } return passa(+d.mursv); }
  }, true);
  /* arrastar para o lado: páginas do feed e stories */
  var sx = null, sy = 0, PVY = 0;
  document.addEventListener('keydown', function (e) { if (!document.getElementById('murpvw')) return; if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); pvPassa(1); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); pvPassa(-1); } else if (e.key === 'Escape') { var w = document.getElementById('murpvw'); if (w) w.remove(); PV = null; } });
  document.addEventListener('touchstart', function (e) { var g = e.target.closest && e.target.closest('#murfd,#murst,#murpvw'); PVY = (document.getElementById('murpvc') || {}).scrollTop || 0; if (!g || !e.touches[0]) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', function (e) { if (sx == null) return; var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
    if (document.getElementById('murpvw')) { var c = document.getElementById('murpvc'), ad = Math.abs(dx), ay = Math.abs(dy);
      if (ad >= 60 && ad > ay * 1.3) return pvPassa(dx < 0 ? 1 : -1);
      if (ay >= 70 && ay > ad * 1.3 && c) { var fimRol = c.scrollTop + c.clientHeight >= c.scrollHeight - 6, topo = c.scrollTop <= 2; if (dy < 0 && fimRol && Math.abs(c.scrollTop - PVY) < 8) return pvPassa(1); if (dy > 0 && topo && PVY <= 2) return pvPassa(-1); }
      return; }
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (document.getElementById('murst')) return passa(dx < 0 ? 1 : -1);
    var b = document.querySelector('#murfd [data-murpg="' + (dx < 0 ? 1 : -1) + '"]'); if (b && !b.disabled) b.click(); }, { passive: true });

  /* publica direto (usado para levar exemplos prontos da equipe para o mural); devolve true/false */
  async function publicaPronto(o) { try { if (!DB || !UID) { ON = 0; await liga(); } if (!DB || !UID) return false; var now = Date.now(), p = Object.assign({ id: 'm' + now.toString(36) + Math.random().toString(36).slice(2, 5), tp: 'f', at: now }, o || {});
      if (p.eq && !(C.equipe && adm())) delete p.eq; var ref = DB.collection('mur').doc(UID), g = await ref.get(), d = (g.exists && g.data()) || {};
      if (p.sd && (d.items || []).some(function (i) { return i && i.sd === p.sd; })) return true;
      var L = (d.items || []).filter(function (i) { return i.tp === 'f' || (i.exp || 0) > now; }).concat([p]).slice(-24); d = comTid({ nick: nick(), items: L }); await ref.set(d); MU[UID] = d; mostra(); return true; } catch (_) { return false; } }
  window.MURAL = { publicarPronto: publicaPronto, reduz: reduz, pronto: function () { return !!(DB && UID); }, publicar: function (pre) { form(pre); }, abrir: abreFeed, posts: function (tp) { return posts(tp || 'f'); }, cor: cor,
    ver: function (k, op) { abrePV(k, op); } };
  var css = document.createElement('style');
  css.textContent = '.mur-pv{width:100%;max-width:560px;margin:0 auto;height:100%;display:grid;grid-template-rows:auto 1fr auto;background:var(--bg,#f1f5f9);color:var(--ink,#0f172a)}.mur-pvt{display:flex;gap:8px;align-items:center;padding:calc(env(safe-area-inset-top) + 10px) 12px 8px}.mur-pvc{overflow:auto;padding:6px 12px 12px;display:grid;align-content:start;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}.mur-pvc>.mur-card,.mur-pvc>div{font-size:16.5px;margin-top:auto;margin-bottom:auto}.mur-pvc img{max-height:62vh;object-fit:contain!important;background:#0001}.mur-pvb{display:flex;gap:8px;align-items:center;padding:8px 12px calc(env(safe-area-inset-bottom) + 10px)}.mur-mxr{justify-self:start;font-size:12.5px;font-weight:700;color:#475569;background:#e2e8f0;border-radius:999px;padding:3px 10px}.mur-pvind{animation:murpvd .22s ease-out}.mur-pvine{animation:murpve .22s ease-out}@keyframes murpvd{from{transform:translateX(40px);opacity:.3}to{transform:none;opacity:1}}@keyframes murpve{from{transform:translateX(-40px);opacity:.3}to{transform:none;opacity:1}}'
    + '#murfh{display:grid;gap:8px;margin:0 0 12px;padding:12px;border-radius:18px;background:var(--card,#fff);box-shadow:0 2px 10px rgba(0,0,0,.06);box-sizing:border-box;min-width:0}.mur-fhl{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:4px;-webkit-overflow-scrolling:touch}.mur-fhc{flex:0 0 72%;max-width:280px;scroll-snap-align:start;display:grid;gap:6px;align-content:start;text-align:left;padding:10px;border-radius:14px;border:1.5px solid #e2e8f0;background:#fff;color:inherit;font:inherit;cursor:pointer;min-height:96px;box-sizing:border-box}.mur-fht{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;font-size:14.5px;line-height:1.35;white-space:pre-wrap;overflow-wrap:anywhere}.mur-bl{display:block;background:var(--card,#fff);border-radius:18px;padding:8px 10px 4px;box-shadow:0 1px 2px rgba(0,0,0,.06),0 6px 16px rgba(0,0,0,.06);margin:0 0 12px}'
    + '.mur-tb{position:relative;width:44px;height:44px;min-width:44px;border-radius:50%;border:0;background:#fff;display:inline-grid;place-items:center;cursor:pointer;padding:0;flex:none;box-shadow:0 1px 3px rgba(0,0,0,.15)}.mur-tb.mur-solto{position:fixed;top:calc(env(safe-area-inset-top) + 70px);right:12px;z-index:2147480300}'
    + '.mur-ti{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-size:21px;background:#fff}.mur-bd{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:#DC2626;color:#fff;font:800 12px/20px system-ui;text-align:center;box-shadow:0 0 0 2px #fff}'
    + '.mur-h{display:flex;justify-content:space-between;align-items:center;gap:8px}.mur-h b{font-size:17px}'
    + '.mur-stk{position:relative;padding-bottom:0}.mur-stk.tem{padding-bottom:10px}.mur-stk.tem::before,.mur-stk.tem::after{content:"";position:absolute;left:10px;right:10px;bottom:5px;height:20px;border-radius:14px;border:1.5px solid #e2e8f0;background:#f8fafc;z-index:0}.mur-stk.tem::after{left:20px;right:20px;bottom:0;background:#f1f5f9}.mur-one{position:relative;z-index:1;display:flex!important;gap:10px;align-items:center;width:100%;max-width:none!important;min-height:84px!important;box-shadow:0 2px 6px rgba(0,0,0,.05)}.mur-mais{flex:none;align-self:center;background:#0f172a;color:#fff;border-radius:999px;padding:4px 10px;font-weight:800;font-size:13px}'
    + '.mur-sqs{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 2px 10px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.mur-sqs::-webkit-scrollbar{display:none}.mur-sqw{position:relative;flex:0 0 112px;scroll-snap-align:start}.mur-sqw.tem::before{content:"";position:absolute;left:6px;right:6px;bottom:-6px;height:20px;border-radius:14px;background:#e2e8f0;z-index:0}.mur-sq{position:relative;z-index:1;display:block;width:112px;height:148px;border-radius:14px;overflow:hidden;border:0;padding:0;background:#0f172a;color:#fff;font:inherit;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.12)}.mur-sqt{position:absolute;inset:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:5;overflow:hidden;padding:32px 9px 34px;font-size:13px;font-weight:700;line-height:1.3;text-align:left;color:#fff;white-space:pre-wrap;overflow-wrap:anywhere}.mur-sqn{position:absolute;left:0;right:0;bottom:0;display:flex;gap:5px;align-items:center;padding:16px 7px 7px;background:linear-gradient(transparent,rgba(0,0,0,.7))}.mur-sqn b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;text-align:left}.mur-sqa{position:absolute;top:6px;left:6px;background:rgba(0,0,0,.5);border-radius:999px;padding:2px 7px;font-size:11px}.mur-sqc{position:absolute;top:6px;right:6px;background:#fff;color:#0f172a;border-radius:999px;min-width:22px;height:22px;display:grid;place-items:center;font-size:12px;font-weight:800}'
    + '.mur-adl{position:absolute;left:10px;bottom:10px;background:#FEF08A;color:#111;font-weight:800;font-size:12px;border-radius:999px;padding:3px 10px}.mur-lin{display:flex;gap:10px;align-items:center;width:100%;min-height:56px;padding:8px 12px;border-radius:16px;border:1.5px solid #e2e8f0;background:var(--card,#fff);color:inherit;font:inherit;cursor:pointer;text-align:left;box-sizing:border-box}.mur-lin .mi{width:34px;height:34px;border-radius:10px;object-fit:cover;flex:none;margin-left:-8px;border:2px solid #fff;background:#e2e8f0}.mur-lin .mi:first-of-type{margin-left:0}'
    + '.mur-row{display:flex;gap:12px;overflow-x:auto;padding:4px 2px 6px;scrollbar-width:none}.mur-row::-webkit-scrollbar{display:none}'
    + '.mur-b{display:grid;justify-items:center;gap:4px;background:none;border:0;padding:0;cursor:pointer;flex:none;width:68px;color:inherit;font:inherit}'
    + '.mur-c{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;color:#fff;font:800 22px system-ui;border:2px solid #fff;flex:none}'
    + '.mur-n{font-size:12.5px;max-width:68px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.mur-l,.mur-ch,.mur-x{min-height:40px;padding:0 12px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;color:#1f2937;font:700 14px system-ui;cursor:pointer;display:inline-flex;align-items:center;gap:4px;text-decoration:none}'
    + '.mur-ch[aria-pressed=true]{background:' + cor() + ';color:#fff;border-color:' + cor() + '}.mur-ch:disabled{opacity:.4}'
    + '.mur-p{min-height:40px;padding:0 14px;border-radius:999px;border:0;background:' + cor() + ';color:#fff;font:800 14.5px system-ui;cursor:pointer}'
    + '.mur-ult{text-align:left;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:8px 10px;font:14px/1.4 system-ui;color:#1f2937;cursor:pointer}'
    + '.mur-vz{color:#64748b;font-size:14px}'
    + '#murfd .mur-f{max-height:none;height:100%;border-radius:0;padding-top:calc(16px + env(safe-area-inset-top));align-content:start}.mur-f{background:#fff;color:#1a1f2b;width:100%;max-width:560px;border-radius:22px 22px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));display:grid;gap:12px;max-height:90vh;overflow:auto;font:16px/1.45 system-ui,sans-serif}'
    + '.mur-top{display:flex;justify-content:space-between;align-items:center;gap:8px;position:sticky;top:-16px;background:#fff;padding:6px 0;z-index:1}'
    + '.mur-card{display:grid;gap:8px;border:1px solid #E2E8F0;border-radius:16px;padding:12px}.mur-lk{color:' + cor() + ';font-weight:700;word-break:break-all}';
  document.head.appendChild(css);
  var mt = 0; new MutationObserver(function () { if (mt) return; mt = setTimeout(function () { mt = 0; mostra(); }, 300); }).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(function () { if (!DB && lg()) ON = 0; liga(); mostra(); }, 4000); setTimeout(liga, 1200);
})();
