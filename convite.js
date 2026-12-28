/* 📨 Convite para todos os apps: mensagens bem-humoradas (sem apelação) para chamar a galera.
   - Aparece no menu da conta (👤) e na tela/caixa de "Configurações", como o papel de parede.
   - Cada app tem as suas mensagens; dá para trocar, editar e mandar pelo WhatsApp, compartilhar ou copiar.
   - O link leva o código de quem convidou (?cv=CÓDIGO&de=Nome): quem chega vê "Você veio pelo convite de…"
     e, quando entra na conta, fica registrado; quem convidou vê quantos amigos já entraram. */
(function () {
  if (window.__cvCarregado) return; window.__cvCarregado = 1;
  var seg = location.pathname.split('/').filter(Boolean);
  var APP = (seg.length > 1 ? seg[seg.length - 2] : seg[0] || 'app').replace(/\W/g, '').toLowerCase();
  if (/\.html?$/.test(seg[seg.length - 1] || '') && seg.length === 1) APP = 'inicio';
  /* texto único para todos os apps: só troca o nome, a frase do que o app faz e o link */
  var M = {
    arena: { n: 'Arena & Arquibancada', e: '🏅', d: 'Lá tem pelada, campeonato, escolinha e caravana pro jogo, tudo perto de casa.' },
    agora: { n: 'Ágora', e: '🏛️', d: 'Lá os debates são organizados por assunto, com respeito e todos os lados.' },
    acheibarato: { n: 'Achei Barato', e: '🛒', d: 'Lá a gente vê as promoções dos mercados e lojas perto de casa e economiza.' },
    prumo: { n: 'Prumo', e: '🧭', d: 'Ele organiza as contas, o MEI e as dívidas num lugar só, sem planilha chata.' },
    respiro: { n: 'Respiro', e: '🌿', d: 'Lá tem parque, cachoeira, hotel fazenda e day use pertinho pra descansar.' },
    levajunto: { n: 'Leva Junto', e: '🚚', d: 'Ele junta quem precisa mandar encomenda com quem já vai fazer o caminho.' },
    tasko: { n: 'Contratante&Trabalhador', e: '🛠️', d: 'Lá quem precisa de um serviço encontra quem faz, perto de casa.' },
    editais: { n: 'Edital Fácil', e: '📑', d: 'Ele junta licitação, crédito e fomento num lugar só.' }
  };
  M.servicos = M.tasko;
  var A = M[APP] || { n: document.title.split(/[:·|–-]/)[0].trim() || 'nosso app', e: '✨', d: 'É bem útil e acho que você vai gostar.' };
  var TV = [
    function () { return 'Oi! 👋 Tô usando o *' + A.n + '* ' + A.e + ' e lembrei de você.\n' + A.d + '\nÉ de graça, e prometo que não é corrente nem pirâmide 😂\nToca no link, dá uma olhada e, se gostar, entra com o e-mail.'; },
    function () { return A.e + ' Notícia boa, sem boleto junto: existe o *' + A.n + '*!\n' + A.d + '\nÉ grátis, não pede cartão e não manda mensagem de madrugada 😴\nDá uma espiada no link 👇'; },
    function () { return 'Psiu! 👀 Achei um app que é a sua cara: o *' + A.n + '* ' + A.e + '\n' + A.d + '\nCusta zero real e zero paciência. Se não gostar, finge que eu nunca mandei 🤫\nOlha aí:'; },
    function () { return '🎉 Convite VIP (mas de graça mesmo) para o *' + A.n + '* ' + A.e + '\n' + A.d + '\nNão precisa de roupa social nem de senha do Wi-Fi 😄\nÉ só tocar no link:'; }
  ];
  var TF = [
    function () { return 'Olá! Recomendo conhecer o *' + A.n + '* ' + A.e + '\n' + A.d + '\nO cadastro é gratuito e leva poucos minutos.\nSe usar, a sua opinião ajuda a melhorar o app: dá para enviar sugestões por ele mesmo.\nAcesse pelo link:'; },
    function () { return 'Convite: ' + A.n + ' ' + A.e + '\n' + A.d + '\nUso gratuito, sem cartão. Você pode conhecer primeiro e se cadastrar depois, se gostar.\nCríticas e sugestões são bem-vindas dentro do próprio app.\nLink de acesso:'; },
    function () { return 'Bom dia! Talvez seja útil para você: o *' + A.n + '* ' + A.e + '\n' + A.d + '\nÉ gratuito. Vale a pena conhecer e, se fizer sentido, criar a sua conta.\nQualquer opinião sobre o app pode ser enviada por ele mesmo.\nAcesse:'; }
  ];
  /* convite para testadores: tarefas concretas de cada app */
  var TK = {
    agora: ['Entre numa sala e responda a um debate', 'Em 🏛️ Gabinetes, faça uma pergunta a alguém (ou a um grupo)', 'Abra um pedido com protocolo e acompanhe a resposta', 'Entre numa 🪧 Manifestação e escreva na conversa'],
    arena: ['Crie ou entre numa pelada e marque Vou', 'Grave um percurso de caminhada ou corrida', 'Procure um campeonato ou time', 'Combine uma carona ou companhia para um jogo'],
    acheibarato: ['Procure um produto e veja onde está mais barato', 'Veja quais mercados estão abertos agora', 'Monte uma lista de compras', 'Cadastre uma promoção que você viu'],
    prumo: ['Lance as contas do mês', 'Cadastre uma dívida e veja o plano para pagar', 'Confira o resumo e as metas', 'Teste o controle do MEI, se você tiver'],
    respiro: ['Ache um parque ou cachoeira perto de você', 'Peça um plano de passeio para a IA', 'Grave uma trilha ou caminhada', 'Avalie um lugar ou mande fotos'],
    levajunto: ['Cadastre uma encomenda para enviar', 'Ofereça uma viagem com espaço sobrando', 'Converse com quem vai levar ou enviar'],
    tasko: ['Procure um profissional perto de você', 'Peça um orçamento', 'Se você presta serviço, monte seu perfil'],
    editais: ['Procure licitações da sua área', 'Veja os créditos e fomentos abertos', 'Salve um edital para acompanhar']
  };
  TK.servicos = TK.tasko;
  var TT = [
    function () { var L = TK[APP] || ['Use o app como usaria no dia a dia']; return 'Oi! O *' + A.n + '* ' + A.e + ' está em fase de testes e procura pessoas para experimentar antes do lançamento.\n' + A.d + '\n\nSe topar, faça isto (leva uns 10 minutos):\n' + L.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n') + '\n\nDepois conte o que achou pelo próprio app, ou responda esta mensagem. Pode criticar sem dó: onde travou, o que não entendeu, o que faltou. É grátis.\nLink:'; },
    function () { var L = TK[APP] || ['Use o app como usaria no dia a dia']; return '🧪 Teste o ' + A.n + ' ' + A.e + ' e ajude a melhorar o app\n' + A.d + '\nTarefas:\n' + L.map(function (x) { return '• ' + x; }).join('\n') + '\nO mais importante é saber onde você travou ou desistiu. Responda esta mensagem ou conte pelo próprio app.\nAcesse:'; }
  ];
  /* Ágora: convite para gabinetes e convite para um debate quente (link direto para o tópico) */
  var TG = [
    function () { return 'Olá! Queria apresentar o *Ágora* 🏛️, uma rede de debates com respeito e todos os lados.\nLá o gabinete atende o cidadão direto pelo app:\n• a equipe responde em nome do vereador ou deputado, sem precisar passar a senha do Instagram;\n• cada pedido chega com número de protocolo, e quem pediu acompanha o andamento;\n• dá para ver as demandas por cidade e bairro e publicar agenda, avisos e enquetes.\nÉ gratuito e o gabinete fica pronto em poucos minutos:'; },
    function () { return 'Bom dia! Sugestão para o gabinete: o *Ágora* 🏛️.\nÉ uma rede de debates organizada por assunto, onde o eleitor pergunta e faz pedidos ao gabinete, e a equipe responde pelo app, com protocolo e andamento de cada pedido.\nAjuda a mostrar trabalho e a organizar as demandas por bairro. Gratuito.\nConheça pelo link:'; }
  ];
  function quentes() { try { var X = window.__agX; if (!X) return []; return X.tops().map(function (t) { var r = (X.resp(t.id) || []), rec = r.filter(function (y) { return Date.now() - (y.at || 0) < 7 * 864e5; }).length; return { t: t, n: r.length, s: rec * 3 + r.length + (Date.now() - (t.at || 0) < 3 * 864e5 ? 4 : 0) }; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 8); } catch (_) { return []; } }
  var QT = null;
  function debate() { var L = quentes(); if (!L.length) { QT = null; return 'Vem debater no *Ágora* 🏛️! Lá os assuntos são organizados por tema, com respeito e todos os lados. Abre um tópico ou dá a sua opinião:'; } var x = L[TI % L.length]; QT = x.t.id;
    var V = [
      function () { return 'Tem um debate pegando fogo no *Ágora* 🏛️:\n“' + x.t.t + '”\n' + (x.n ? x.n + (x.n === 1 ? ' opinião' : ' opiniões') + ' até agora. ' : 'Ninguém respondeu ainda: a primeira opinião pode ser a sua. ') + 'De que lado você fica?\nToca no link e dá a sua:'; },
      function () { return 'Queria saber a sua opinião sobre isto 👇\n“' + x.t.t + '”\nEstá sendo debatido no *Ágora* 🏛️, com respeito e todos os lados. Responde lá:'; }
    ]; return V[Math.floor(TI / L.length) % V.length](); }
  var TI = 0, TOM = 'f';
  try { TOM = localStorage.getItem('cv_tom') || 'f'; } catch (_) {}
  function texto() { if (APP === 'agora' && TOM === 'b') return debate(); QT = null; var L = TOM === 'd' ? TV : TOM === 't' ? TT : (TOM === 'g' && APP === 'agora') ? TG : TF; return L[TI % L.length](); }

  function lg() { try { return !!(window.IA_AUTH && IA_AUTH.logado && IA_AUTH.logado()); } catch (_) { return false; } }
  function nome() { try { return String((window.IA_AUTH && IA_AUTH.nome && IA_AUTH.nome()) || '').trim().split(' ')[0]; } catch (_) { return ''; } }
  function es(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function aviso(t) { var e = document.getElementById('toast'); if (e) { e.textContent = t; e.hidden = false; e.style.display = ''; clearTimeout(aviso.h); aviso.h = setTimeout(function () { e.hidden = true; }, 3500); return; } var d = document.createElement('div'); d.textContent = t; d.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#111827;color:#fff;padding:10px 16px;border-radius:12px;z-index:99999;font:600 14px system-ui;max-width:90vw;text-align:center'; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3500); }

  /* código curto de quem convida (a partir da conta) */
  var UID = null, DB = null;
  function cod(u) { u = u || ''; var h = 2166136261; for (var i = 0; i < u.length; i++) { h ^= u.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } var A2 = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', s = ''; for (var k = 0; k < 7; k++) { s += A2[h % A2.length]; h = Math.floor(h / A2.length) + (k + 3) * 7919; } return s; }
  async function liga() { var cl = null; try { cl = window.claude; } catch (_) {} if (!cl || !cl.use) return false; try { var u = await cl.use('user'); if (u) UID = await u.id(); } catch (_) {} try { DB = lg() ? await cl.use('db') : null; } catch (_) { DB = null; } return true; }
  function nomeConv() { var c = document.getElementById('cvnm'), i = document.getElementById('cvnn'); if (c && !c.checked) return ''; if (i) return String(i.value || '').trim().slice(0, 30); try { var sv = localStorage.getItem('cv_nome'); if (sv === '0') return ''; if (sv) return sv; } catch (_) {} return ''; }
  function link() { var u = location.origin + location.pathname, q = []; if (UID && lg()) q.push('cv=' + cod(UID)); var n = nomeConv(); if (n) q.push('de=' + encodeURIComponent(n)); if (!q.length) q.push('cv=0'); return u + (q.length ? '?' + q.join('&') : ''); }

  /* quem chegou por convite */
  var CHEGOU = null;
  try { var qs = new URLSearchParams(location.search), c0 = qs.get('cv'), d0 = qs.get('de'); if (c0 || d0) { CHEGOU = { c: String(c0 || '').slice(0, 12), d: String(d0 || '').slice(0, 30), app: APP, at: Date.now() }; if (!localStorage.getItem('cv_veio_' + APP)) localStorage.setItem('cv_veio_' + APP, JSON.stringify(CHEGOU)); qs.delete('cv'); qs.delete('de'); var r = qs.toString(); history.replaceState(history.state, '', location.pathname + (r ? '?' + r : '') + location.hash); } } catch (_) {}
  function boasVindas() { if (!CHEGOU) return; if (lg()) { aviso('👋 Que bom ver você por aqui' + (CHEGOU.d ? ' (convite de ' + CHEGOU.d + ')' : '') + '!'); return; }
    var de = CHEGOU.d ? es(CHEGOU.d) : '';
    var b = document.createElement('div'); b.id = 'cvbv'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', 'Convite');
    b.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;font:15px system-ui';
    b.innerHTML = '<div style="background:#fff;color:#111827;border-radius:24px;padding:22px 18px;max-width:440px;width:100%;display:grid;gap:12px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.3)">'
      + '<div style="font-size:52px;line-height:1">' + A.e + '</div>'
      + '<b style="font-size:21px">' + (de ? de + ' te chamou pro ' + es(A.n) + '! 🎉' : 'Você foi convidado(a) a conhecer o ' + es(A.n)) + '</b>'
      + '<span style="color:#374151">' + es(A.d) + '</span>'
      + '<span style="color:#374151">Crie sua conta com o e-mail (leva menos de um minuto, sem complicação) e já sai usando. ' + (CHEGOU.d ? de + ' vai gostar de ver você por aqui. 😉' : '') + '</span>'
      + (CHEGOU.d ? '' : '<span style="color:#374151">Depois de usar, conte o que achou: críticas e sugestões ajudam a melhorar o app.</span>')
      + (window.IA_AUTH && IA_AUTH.entrar ? '<button type="button" data-cvbve style="border:0;background:#16a34a;color:#fff;border-radius:16px;padding:14px;font:800 17px system-ui">✨ Criar minha conta</button>' : '')
      + '<button type="button" data-cvbvx style="border:1px solid #d1d5db;background:#fff;color:#111827;border-radius:16px;padding:12px;font:600 15px system-ui">Só dar uma olhada primeiro</button>'
      + '<span style="color:#6b7280;font-size:12.5px">É de graça. Sem conta, dá para olhar à vontade; com conta, você salva suas coisas e participa.</span></div>';
    document.body.appendChild(b); try { b.querySelector('button').focus(); } catch (_) {} }
  /* quando quem chegou por convite entra na conta, fica anotado (uma vez) */
  async function registra() { var v = null; try { v = JSON.parse(localStorage.getItem('cv_veio_' + APP) || 'null'); } catch (_) {} if (!v || !v.c || v.ok || !lg()) return; await liga(); if (!DB || !UID || cod(UID) === v.c) return;
    try { var ref = DB.collection('cvr').doc(UID), g = await ref.get(), o = (g.exists && g.data()) || {}; o.items = (o.items || []).filter(function (x) { return x.app !== APP; }); o.items.push({ por: v.c, app: APP, at: Date.now() }); o.items = o.items.slice(-30); o.nick = nome().slice(0, 30); await ref.set(o); v.ok = 1; localStorage.setItem('cv_veio_' + APP, JSON.stringify(v)); } catch (_) {} }
  async function quantos() { if (!lg()) return null; await liga(); if (!DB || !UID) return null; var me = cod(UID), n = 0, nomes = []; try { var sn = await DB.collection('cvr').get(); sn.docs.forEach(function (d) { var o = d.data() || {}; (o.items || []).forEach(function (x) { if (x.por === me) { n++; if (o.nick && nomes.indexOf(o.nick) < 0) nomes.push(o.nick); } }); }); } catch (_) { return null; } return { n: n, nomes: nomes }; }

  /* tela do convite */
  function abrir() {
    var o = document.getElementById('cvov'); if (!o) { o = document.createElement('div'); o.id = 'cvov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Convidar amigos'); document.body.appendChild(o); }
    o.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(15,23,42,.5);display:flex;align-items:flex-end;justify-content:center;font:15px system-ui';
    var em = A.e;
    o.innerHTML = '<div style="background:#fff;color:#111827;width:100%;max-width:560px;border-radius:24px 24px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));display:grid;gap:12px;max-height:92vh;overflow:auto">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:20px">📨 Chamar a galera</b><button type="button" data-cvx style="border:1px solid #d1d5db;background:#fff;border-radius:12px;padding:8px 14px;font:600 15px system-ui">Fechar</button></div>'
      + '<span style="color:#4b5563">A mensagem já vem pronta. Se quiser, mude alguma palavra e mande. Quem tocar no link cai direto no ' + es(A.n) + '. ' + em + '</span>'
      + '<textarea id="cvtx" rows="7" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:14px;padding:12px;font:15px/1.4 system-ui;resize:vertical">' + es(texto()) + '</textarea>'
      + '<span style="font-size:13px;color:#6b7280">📲 Junto vão o link e o passo a passo para instalar o app no Android e no iPhone.</span>'
      + (function () { var sv = null; try { sv = localStorage.getItem('cv_nome'); } catch (_) {} var on = !!(sv && sv !== '0'), nm = (sv && sv !== '0') ? sv : nome(); return '<div style="display:grid;gap:6px;border:1px solid #e5e7eb;border-radius:14px;padding:10px"><label style="display:flex;gap:8px;align-items:center;font-weight:700"><input type="checkbox" id="cvnm"' + (on ? ' checked' : '') + ' style="width:22px;height:22px"> Mostrar meu nome no convite</label><input id="cvnn" maxlength="30" value="' + es(nm) + '" placeholder="Como você quer aparecer (ex.: Leo)"' + (on ? '' : ' hidden') + ' style="border:1px solid #d1d5db;border-radius:12px;padding:10px;font:15px system-ui"><span id="cvnx" style="color:#6b7280;font-size:13px">' + (on ? 'Quem abrir verá: “' + es(nm || 'Você') + ' te chamou pro ' + es(A.n) + '!”' : 'Quem abrir verá: “Você foi convidado(a) a conhecer o ' + es(A.n) + '”') + '</span></div>'; })()
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span style="font-weight:700;font-size:14px">Jeito da mensagem:</span><button type="button" data-cvtom="f" style="border:1px solid #d1d5db;border-radius:999px;padding:7px 12px;font:700 14px system-ui;' + (TOM !== 'd' && TOM !== 't' && TOM !== 'g' && TOM !== 'b' ? 'background:#111827;color:#fff' : 'background:#fff;color:#111827') + '">👔 Formal</button><button type="button" data-cvtom="d" style="border:1px solid #d1d5db;border-radius:999px;padding:7px 12px;font:700 14px system-ui;' + (TOM === 'd' ? 'background:#111827;color:#fff' : 'background:#fff;color:#111827') + '">😄 Divertida</button><button type="button" data-cvtom="t" style="border:1px solid #d1d5db;border-radius:999px;padding:7px 12px;font:700 14px system-ui;' + (TOM === 't' ? 'background:#111827;color:#fff' : 'background:#fff;color:#111827') + '">🧪 Testador</button>' + (APP === 'agora' ? '<button type="button" data-cvtom="b" style="border:1px solid #d1d5db;border-radius:999px;padding:7px 12px;font:700 14px system-ui;' + (TOM === 'b' ? 'background:#111827;color:#fff' : 'background:#fff;color:#111827') + '">🔥 Debate quente</button><button type="button" data-cvtom="g" style="border:1px solid #d1d5db;border-radius:999px;padding:7px 12px;font:700 14px system-ui;' + (TOM === 'g' ? 'background:#111827;color:#fff' : 'background:#fff;color:#111827') + '">🏛️ Para gabinete</button>' : '') + '<button type="button" data-cvtroca style="border:1px solid #d1d5db;background:#fff;border-radius:12px;padding:7px 12px;font:600 14px system-ui">🔀 Outra mensagem</button></div>'
      + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">'
      + '<button type="button" data-cvwa style="border:0;background:#16a34a;color:#fff;border-radius:14px;padding:12px 6px;font:700 15px system-ui">🟢 WhatsApp</button>'
      + '<button type="button" data-cvig style="border:0;background:linear-gradient(45deg,#f59e0b,#e11d48,#7c3aed);color:#fff;border-radius:14px;padding:12px 6px;font:700 15px system-ui">📸 Instagram</button>'
      + '<button type="button" data-cvfb style="border:0;background:#1877f2;color:#fff;border-radius:14px;padding:12px 6px;font:700 15px system-ui">📘 Facebook</button>'
      + '<button type="button" data-cvsh style="border:0;background:#2563eb;color:#fff;border-radius:14px;padding:12px 6px;font:700 15px system-ui">📤 Outros</button>'
      + '<button type="button" data-cvcp style="border:1px solid #d1d5db;background:#fff;border-radius:14px;padding:12px 6px;font:700 15px system-ui">📋 Copiar</button></div>'
      + '<span style="color:#6b7280;font-size:13px">Vai do seu celular para os seus contatos, como uma conversa normal. Nada é mandado sozinho.</span>'
      + '<div id="cvst" style="color:#4b5563;font-size:14px">' + (lg() ? 'Contando quem já entrou pelo seu convite…' : 'Entre na sua conta para ver quantos amigos entraram pelo seu convite.') + '</div></div>';
    if (lg()) quantos().then(function (r) { var s = document.getElementById('cvst'); if (!s) return; if (!r) { s.textContent = ''; return; } s.innerHTML = r.n ? '🎉 <b>' + r.n + ' ' + (r.n === 1 ? 'amigo já entrou' : 'amigos já entraram') + '</b> pelo seu convite' + (r.nomes.length ? ': ' + es(r.nomes.slice(0, 8).join(', ')) : '') + '. Valeu por espalhar!' : 'Ninguém entrou pelo seu convite ainda. O primeiro a gente nunca esquece. 😄'; });
  }
  function instTx() { return '📲 *Para ter o ' + A.n + ' como app no celular:*\n• Android: abra o link no Chrome, toque nos 3 pontinhos ⋮ e em “Instalar app” (ou “Adicionar à tela inicial”).\n• iPhone: abra no Safari, toque em Compartilhar ⬆️ e em “Adicionar à Tela de Início”.\nPronto: o ícone fica junto dos seus outros apps, sem ocupar espaço.'; }
  function msgFinal() { var t = document.getElementById('cvtx'); return ((t && t.value) || texto()).trim() + '\n' + link() + (APP === 'agora' && TOM === 'b' && QT ? '#t=' + encodeURIComponent(QT) : '') + '\n\n' + instTx(); }
  window.CONVITE = { abrir: function () { liga().then(abrir); }, link: link, app: A.n };

  /* onde o botão aparece: menu da conta (👤) e Configurações */
  function poeHome() {
    if (document.querySelector('.tk-cv')) { var o0 = document.getElementById('cvhome'); if (o0) o0.remove(); var w0 = document.getElementById('cvhomew'); if (w0) w0.remove(); return; }
    var mp = document.querySelector('header.top .mk-plus'); if (mp && mp.offsetParent) { if (!document.getElementById('cvhome')) { var bb = document.createElement('button'); bb.type = 'button'; bb.id = 'cvhome'; bb.className = 'mk-plus'; bb.setAttribute('data-cvopen', '1'); bb.textContent = '🎉 Convidar amigos'; bb.style.marginLeft = '6px'; bb.style.marginRight = 'auto'; var br = document.createElement('span'); br.id = 'cvhomebr'; br.style.cssText = 'flex-basis:100%;height:6px;margin:0'; mp.insertAdjacentElement('beforebegin', br); mp.insertAdjacentElement('afterend', bb); } return; }
    var an = document.querySelector('#mk-brand,#ag-brand,#app > .hero');
    if ((!an || !an.offsetParent) && A.n.indexOf('Contratante') === 0 && (window.__cvHome || (function () { try { return typeof S !== 'undefined' && S && (S.v === 'home' || S.v === 'welcome'); } catch (_) { return false; } })())) { var ap = document.getElementById('app'); if (ap && ap.firstElementChild) { if (document.getElementById('cvhome')) return; var b0 = document.createElement('div'); b0.style.cssText = 'padding:12px 16px 0'; b0.id = 'cvhomew'; ap.insertBefore(b0, ap.firstElementChild); an = b0; } }
    if (!an || !an.offsetParent) return;
    var nx = an.nextElementSibling; if (nx && nx.id === 'cvhome') return; var old = document.getElementById('cvhome'); if (old) old.remove();
    var b = document.createElement('button'); b.type = 'button'; b.id = 'cvhome'; b.setAttribute('data-cvopen', '1');
    b.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;gap:6px;width:auto;justify-self:start;align-self:flex-start;max-width:100%;box-sizing:border-box;margin:0 0 12px;border:2px solid rgba(124,58,237,.55);background:rgba(255,255,255,.9);color:#4c1d95;border-radius:999px;padding:8px 16px;font:800 14.5px system-ui;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.08)';
    b.innerHTML = '🎉 Convidar amigos';
    an.insertAdjacentElement('afterend', b);
  }
  (function hk() { if (typeof window.xappsShow !== 'function') { if ((hk.n = (hk.n || 0) + 1) < 40) setTimeout(hk, 500); return; } if (window.xappsShow.__cv) return; var o = window.xappsShow; window.xappsShow = function (on) { window.__cvHome = !!on; try { o.apply(this, arguments); } catch (_) {} setTimeout(function () { try { poeHome(); } catch (_) {} }, 50); }; window.xappsShow.__cv = 1; })();
  function poe() {
    try { poeHome(); } catch (_) {}
    var pb = document.querySelector('#pr-pop:not([hidden]) .pr-box');
    if (pb && !pb.querySelector('[data-cvopen]')) { var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'pr-b'; bt.setAttribute('data-cvopen', '1'); bt.textContent = '📨 Convidar amigos'; var ul = pb.querySelector('[data-pp="fechar"]'); pb.insertBefore(bt, ul || null); }
    if (document.getElementById('cvcard')) return;
    var aq = document.querySelector('[data-cv-aqui]'); var box = null;
    if (aq && aq.offsetParent !== null) box = aq;
    else { var hs = document.querySelectorAll('h1,h2,h3,.shh,.ttl,.title'); for (var i = 0; i < hs.length && !box; i++) { var h = hs[i], t = (h.textContent || '').replace(/[⚙️️]/g, '').trim(); if (!/^Configura[çc][õo]es$/i.test(t) || !h.offsetParent || h.closest('header,nav,button,a')) continue; box = h.closest('[role=dialog],.sheet,.sh,.mdl,#pr-pop,.modal,.pop') || h.closest('main,#app,#v') || h.parentElement; var k = 0; while (box && box.parentElement && k++ < 4) { var cs = getComputedStyle(box); if (/flex/.test(cs.display) && !/column/.test(cs.flexDirection)) box = box.parentElement; else break; } } }
    if (!box) return;
    var c = document.createElement('div'); c.id = 'cvcard'; c.style.cssText = 'display:grid;gap:6px;border:2px dashed #93c5fd;border-radius:16px;padding:12px;margin-top:10px;background:rgba(239,246,255,.9);color:#111827';
    c.innerHTML = '<b>📨 Convidar amigos</b><span style="font-size:14px;color:#4b5563">Mande o ' + es(A.n) + ' para a galera com uma mensagem pronta.</span><button type="button" data-cvopen="1" style="justify-self:start;border:0;background:#2563eb;color:#fff;border-radius:12px;padding:10px 16px;font:700 15px system-ui">Chamar a galera</button>';
    var wp = box.querySelector('#wpcard'); if (wp) wp.after(c); else box.appendChild(c);
  }

  window.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-cvopen],[data-cvx],[data-cvwa],[data-cvsh],[data-cvcp],[data-cvig],[data-cvfb],[data-cvtroca],[data-cvtom],[data-cvbvx],[data-cvbve]'); if (!t) { var ov = document.getElementById('cvov'); if (ov && e.target === ov) ov.remove(); return; }
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    var d = t.dataset;
    if (d.cvopen) { try { var pp = document.getElementById('pr-pop'); if (pp && pp.contains(t)) pp.hidden = true; } catch (_) {} return window.CONVITE.abrir(); }
    if (d.cvx !== undefined) { var o = document.getElementById('cvov'); if (o) o.remove(); return; }
    if (d.cvtom) { TOM = d.cvtom; TI = 0; try { localStorage.setItem('cv_tom', TOM); } catch (_) {} abrir(); return; }
    if (d.cvtroca !== undefined) { TI++; var tx = document.getElementById('cvtx'); if (tx) tx.value = texto(); return; }
    if (d.cvfb !== undefined) { var mf = msgFinal(); try { navigator.clipboard.writeText(mf); } catch (_) {} aviso('Texto copiado: no Facebook, é só colar na publicação. 😉'); window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(link()), '_blank', 'noopener'); return; }
    if (d.cvig !== undefined) { var mi = msgFinal(); try { navigator.clipboard.writeText(mi); } catch (_) {} if (navigator.share) { navigator.share({ title: A.n, text: mi }).catch(function () {}); aviso('Escolha o Instagram na lista. O texto também ficou copiado.'); } else { aviso('Texto copiado: cole no story, no direct ou na bio. 😉'); window.open('https://www.instagram.com/', '_blank', 'noopener'); } return; }
    if (d.cvwa !== undefined) { window.open('https://wa.me/?text=' + encodeURIComponent(msgFinal()), '_blank', 'noopener'); return; }
    if (d.cvsh !== undefined) { var m = msgFinal(); if (navigator.share) navigator.share({ title: A.n, text: m }).catch(function () {}); else { try { navigator.clipboard.writeText(m); aviso('Convite copiado. É só colar onde quiser.'); } catch (_) {} } return; }
    if (d.cvcp !== undefined) { try { navigator.clipboard.writeText(msgFinal()).then(function () { aviso('Convite copiado. É só colar onde quiser. 😉'); }); } catch (_) { aviso('Não consegui copiar; segure no texto para copiar.'); } return; }
    if (d.cvbvx !== undefined) { var b = document.getElementById('cvbv'); if (b) b.remove(); return; }
    if (d.cvbve !== undefined) { var b2 = document.getElementById('cvbv'); if (b2) b2.remove(); try { IA_AUTH.entrar('Crie sua conta com o e-mail para aproveitar o ' + A.n + '. É rapidinho e de graça.'); } catch (_) {} return; }
  }, true);
  function upNm() { var c = document.getElementById('cvnm'), i = document.getElementById('cvnn'), x = document.getElementById('cvnx'); if (!c || !i) return; i.hidden = !c.checked; var v = String(i.value || '').trim(); try { localStorage.setItem('cv_nome', c.checked ? (v || nome()) : '0'); } catch (_) {} if (x) x.textContent = c.checked ? 'Quem abrir verá: “' + (v || 'Você') + ' te chamou pro ' + A.n + '!”' : 'Quem abrir verá: “Você foi convidado(a) a conhecer o ' + A.n + '”'; }
  document.addEventListener('input', function (e) { if (e.target && (e.target.id === 'cvnn' || e.target.id === 'cvnm')) upNm(); }, true);
  document.addEventListener('change', function (e) { if (e.target && e.target.id === 'cvnm') upNm(); }, true);
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var o = document.getElementById('cvov'); if (o) o.remove(); } });

  var q = 0; function vai() { if (q) return; q = requestAnimationFrame(function () { q = 0; try { poe(); } catch (_) {} }); }
  function inicia() { var n0 = 0; (function lt() { n0++; try { if (window.claude && window.claude.use) { liga(); return; } } catch (_) {} if (n0 < 40) setTimeout(lt, 250); })(); new MutationObserver(vai).observe(document.body, { childList: true, subtree: true }); vai(); (function bv(k) { if (k < 12 && (!window.IA_AUTH || !document.body)) return setTimeout(function () { bv(k + 1); }, 300); setTimeout(boasVindas, 1500); })(0); var foi = lg(); registra(); setInterval(function () { var a = lg(); if (a && !foi) registra(); foi = a; }, 3000); }
  if (document.body) inicia(); else document.addEventListener('DOMContentLoaded', inicia);
})();
