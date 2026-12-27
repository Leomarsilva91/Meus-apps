/* seguranca.js — "Segurança e emergência" do Respiro e do Arena.
   Telefones de emergência (toque para ligar), mandar a localização e os cuidados oficiais
   (Ministério da Saúde, Bombeiros, ICMBio, Ministério do Turismo, INPE).
   Uso: window.SEG_APP='respiro'|'arena' antes de carregar; abre com SEG.abre() ou qualquer botão [data-segopen]. */
(function () {
  if (window.SEG) return;
  var APP = window.SEG_APP || (/arena/.test(location.pathname) ? 'arena' : 'respiro');
  var COR = APP === 'arena' ? '#0F7B4F' : '#2D6A4F';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var TEL = [
    ['192', '🚑', 'SAMU', 'Mal-estar, desmaio, dor no peito, picada de cobra, queda'],
    ['193', '🚒', 'Bombeiros', 'Afogamento, resgate em trilha ou cachoeira, incêndio'],
    ['190', '🚓', 'Polícia Militar', 'Crime, ameaça, violência'],
    ['199', '🏠', 'Defesa Civil', 'Enchente, deslizamento, temporal'],
    ['08007226001', '☎️', 'Disque-Intoxicação (Anvisa)', 'Picada de cobra, escorpião ou aranha; planta ou produto tóxico. Grátis, 24 horas']
  ];

  /* Cada tema: [id, título, [itens], [[fonte, link opcional]]] */
  var T = {
    calor: ['🌡️ Calor forte e sol', [
      'Evite sol direto das 10h às 16h. Deixe treinos e trilhas longas para cedo ou fim de tarde.',
      'Beba água antes de sentir sede, durante e depois. Leve garrafa.',
      'Roupa leve e clara, chapéu ou boné e protetor solar.',
      'No calor muito forte, diminua o ritmo ou deixe a atividade para outro dia.',
      '<b>Sinais de alerta:</b> tontura, fraqueza, enjoo, dor de cabeça, cãibras, suor demais ou pele quente e seca, confusão.',
      '<b>O que fazer:</b> pare, vá para a sombra, beba água aos poucos, molhe o corpo. Se não melhorar ou a pessoa ficar confusa, ligue <b>192</b>.'
    ], [['Ministério da Saúde · Calor', 'https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/c/calor']]],
    raio: ['⛈️ Temporal e raios', [
      'Viu nuvem carregada ou ouviu trovão: pare a pelada, o treino ou a trilha e procure abrigo.',
      'Bons abrigos: dentro de casa ou prédio, ou dentro de carro com portas e vidros fechados.',
      'Saia de campo aberto, topo de morro, beira de lago, rio ou piscina.',
      'Não fique embaixo de árvore isolada, poste, torre ou cerca de arame.',
      'Espere uns 30 minutos depois do último trovão antes de voltar.'
    ], [['INPE · Grupo de Eletricidade Atmosférica (ELAT)', '']]],
    agua: ['🌊 Rio, cachoeira e piscina', [
      'Prefira lugares com guarda-vidas.',
      'Entre na água com os pés primeiro. Nunca mergulhe de cabeça onde não conhece o fundo.',
      'Não salte de pedras ou partes altas da cachoeira.',
      '<b>Cabeça d\'água:</b> a chuva na serra pode encher o rio de repente. Água ficando barrenta, galhos descendo ou barulho mais forte: saia na hora e vá para o alto.',
      'Criança perto da água sempre com um adulto olhando, sem distração.',
      'Bebida alcoólica e água não combinam.',
      'Viu alguém se afogando: ligue <b>193</b> e jogue algo que boie. Não entre na água se não for treinado.'
    ], [['Corpo de Bombeiros de MG · Dicas contra afogamentos', 'https://www.bombeiros.mg.gov.br/storage/files/13/Cartilha%20de%20Dicas%20Preventivas%20-%20Afogamentos%20-%20MOBILE.pdf'], ['Sobrasa (Sociedade Brasileira de Salvamento Aquático)', 'https://www.sobrasa.org/']]],
    bicho: ['🐍 Cobra, escorpião e aranha', [
      'Use bota ou tênis fechado e calça. Olhe onde pisa e onde põe a mão (pedras, troncos, buracos).',
      'Sacuda calçados, roupas e mochila antes de usar.',
      '<b>Se for picado:</b> lave o local com água e sabão, mantenha a pessoa calma e em repouso e procure logo o hospital. O soro é dado lá.',
      '<b>Não faça:</b> torniquete ou garrote, cortar ou furar o local, chupar o veneno, nem pôr álcool, café, folhas ou terra.',
      'Ligue <b>192</b> ou o <b>Disque-Intoxicação 0800 722 6001</b>. Se der, tire foto do bicho de longe, sem arriscar.'
    ], [['Ministério da Saúde · Animais peçonhentos', 'https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/e/enchentes/cuidados-com-animais-peconhentos'], ['Secretaria da Saúde do Paraná · Acidentes por serpentes', 'https://www.saude.pr.gov.br/Pagina/Acidentes-por-serpentes']]],
    trilha: ['🥾 Antes e durante a trilha', [
      'Avise alguém aonde vai, por qual caminho e a hora que pretende voltar.',
      'Leve água, lanche, lanterna, apito, capa de chuva, kit de primeiros socorros e celular carregado.',
      'Veja a previsão do tempo e volte antes de escurecer.',
      'Siga a sinalização e não saia da trilha. Nas trilhas oficiais, as pegadas amarelas e pretas mostram o caminho.',
      'Trilha difícil ou que você não conhece: vá com guia ou condutor credenciado e nunca sozinho.',
      'Perdeu o caminho: pare, fique onde está, use o apito e ligue <b>193</b>. Mande sua localização (botão acima).'
    ], [['ICMBio · Visitação nos parques', 'https://www.gov.br/icmbio/pt-br'], ['Ministério do Turismo · Turismo seguro em ambientes naturais', 'https://www.gov.br/turismo/pt-br/centrais-de-conteudo-/publicacoes/consumidor-turista/consumidor-turista-no-5-turismo-seguro-em-ambientes-naturais.pdf']]],
    natureza: ['🌿 Cuidar do lugar (e de você)', [
      'Fogueira só onde for permitido. Não jogue bituca de cigarro no mato.',
      'Viu fumaça ou fogo no mato: afaste-se contra o vento e ligue <b>193</b>.',
      'Leve seu lixo de volta, inclusive resto de comida.',
      'Não dê comida a animais silvestres nem chegue perto deles. Macaco, quati e outros podem morder e transmitir doenças.',
      'Não arranque plantas e não leve pedras ou bichos.',
      'Respeite horários, áreas fechadas e regras de cada parque.'
    ], [['ICMBio', 'https://www.gov.br/icmbio/pt-br']]],
    corpo: ['🏃 Antes de começar a se exercitar', [
      'Comece devagar e aumente aos poucos, semana a semana.',
      'Tem doença do coração, pressão alta, diabetes ou ficou muito tempo parado? Converse com um profissional de saúde antes de puxar o ritmo.',
      'Aqueça antes e desacelere no fim.',
      'Beba água e não treine em jejum longo nem logo depois de comer muito.',
      'Respeite dor. Dor forte ou que piora não é "frescura": pare.'
    ], [['Ministério da Saúde · Guia de Atividade Física para a População Brasileira', 'https://bvsms.saude.gov.br/bvs/publicacoes/guia_atividade_fisica_populacao_brasileira.pdf']]],
    parar: ['🛑 Sinais para parar na hora', [
      'Dor, aperto ou peso no peito.',
      'Falta de ar muito maior que o normal.',
      'Tontura, visão escura, desmaio ou coração disparado.',
      'Pare, sente ou deite, e ligue <b>192</b>. Não deixe a pessoa sozinha.',
      'Se a pessoa desmaiou e não respira: ligue 192 e siga o que o atendente mandar.'
    ], [['Ministério da Saúde', 'https://bvsms.saude.gov.br/bvs/publicacoes/guia_atividade_fisica_populacao_brasileira.pdf']]],
    radical: ['🪂 Esportes radicais e aventura', [
      'Rapel, tirolesa, rafting, voo livre, escalada: contrate empresa ou guia com cadastro no <b>Cadastur</b> (Ministério do Turismo).',
      'Pergunte se seguem a norma de segurança do turismo de aventura (<b>ABNT NBR ISO 21101</b>). Se não souberem responder, desconfie.',
      'Antes de começar, a empresa deve explicar os riscos, o que fazer e o que não fazer.',
      'Equipamento de proteção em bom estado e do seu tamanho: capacete, colete, cinto.',
      'Respeite seus limites, o tempo (chuva, vento) e as ordens do guia. Nunca pratique sozinho.'
    ], [['Ministério do Turismo · Cadastur', 'https://cadastur.turismo.gov.br/'], ['Ministério do Turismo · Turismo seguro em ambientes naturais', 'https://www.gov.br/turismo/pt-br/centrais-de-conteudo-/publicacoes/consumidor-turista/consumidor-turista-no-5-turismo-seguro-em-ambientes-naturais.pdf']]],
    rua: ['🚴 Correr e pedalar na rua', [
      'Prefira parques, ciclovias e ruas calmas.',
      'Na bicicleta, use capacete e respeite o trânsito.',
      'À noite, roupa clara, luzes e refletivos para ser visto.',
      'Fone baixo ou só de um lado, para ouvir carros e pessoas.',
      'Leve documento e um contato de emergência.'
    ], [['Ministério da Saúde', 'https://bvsms.saude.gov.br/bvs/publicacoes/guia_atividade_fisica_populacao_brasileira.pdf']]]
  };
  var ORDEM = APP === 'arena' ? ['parar', 'corpo', 'calor', 'raio', 'radical', 'rua', 'agua', 'bicho'] : ['trilha', 'bicho', 'agua', 'raio', 'calor', 'natureza', 'radical', 'parar'];

  function css() {
    if (document.getElementById('seg-css')) return;
    var s = document.createElement('style'); s.id = 'seg-css';
    s.textContent = '#segv{position:fixed;inset:0;z-index:9999;background:var(--bg,#F4F7F5);color:var(--ink,#18271E);overflow:auto;-webkit-overflow-scrolling:touch;padding:calc(env(safe-area-inset-top) + 8px) 12px calc(env(safe-area-inset-bottom) + 40px);font-family:inherit}'
      + '#segv .hd{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--bg,#F4F7F5);padding:6px 0 8px}'
      + '#segv .hd b{font-size:18px}#segv .fx{min-height:46px;padding:0 18px;border-radius:14px;border:2px solid ' + COR + ';background:#fff;color:' + COR + ';font:inherit;font-weight:800;font-size:16px}'
      + '#segv .tl{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0 10px}#segv .tl a{display:grid;gap:2px;text-decoration:none;color:inherit;background:#fff;border:2px solid #c0392b33;border-radius:16px;padding:10px}#segv .tl a b{font-size:22px;color:#b3261e}#segv .tl a span{font-size:13px;font-weight:700}#segv .tl a i{font-style:normal;font-size:12px;color:#555;line-height:1.25}#segv .tl a.w{grid-column:1/-1}'
      + '#segv .loc{width:100%;min-height:52px;border-radius:16px;border:0;background:#b3261e;color:#fff;font:inherit;font-weight:800;font-size:16px;margin-bottom:6px}'
      + '#segv .bx{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}#segv .bx>button{min-height:84px;border-radius:16px;border:1px solid #0001;background:#fff;color:inherit;font:inherit;font-weight:700;font-size:14px;padding:10px;text-align:left;display:grid;align-content:center;gap:2px}#segv .bx>button span{font-size:12px;font-weight:600;color:' + COR + '}#segv .bx>button.on{outline:3px solid ' + COR + '}'
      + '#segv .tx{background:#fff;border-radius:16px;padding:12px 14px;margin-top:10px;border:2px solid ' + COR + '33}#segv .tx h3{margin:0 0 6px;font-size:17px;display:flex;justify-content:space-between;align-items:center;gap:8px}#segv .tx h3 button{border:0;background:#eee;border-radius:10px;min-height:38px;padding:0 12px;font:inherit;font-weight:700}#segv .tx ul{margin:0;padding-left:18px;display:grid;gap:7px;font-size:15px;line-height:1.4}#segv .tx .fo{margin-top:10px;font-size:12px;color:#555;display:grid;gap:3px}#segv .tx .fo a{color:' + COR + '}'
      + '#segv .ob{font-size:12px;color:#555;margin-top:14px;line-height:1.4}'
      + '.atalhos>.seg-home{order:20!important}.seg-home{display:grid;gap:4px;text-align:left;cursor:pointer;border:2px solid #b3261e!important;background:color-mix(in srgb,#b3261e 6%,var(--card,#fff))!important}';
    document.head.appendChild(s);
  }
  var ABERTO = '';
  function corpo() {
    var h = '<div class="hd"><b>🛟 Segurança e emergência</b><button type="button" class="fx" data-segx="1">Fechar</button></div>'
      + '<span style="font-size:13px;color:#555">Em emergência, toque no número para ligar:</span>'
      + '<div class="tl">' + TEL.map(function (t, i) { return '<a href="tel:' + t[0] + '" class="' + (i === TEL.length - 1 ? 'w' : '') + '"><b>' + t[1] + ' ' + (t[0].length > 4 ? '0800 722 6001' : t[0]) + '</b><span>' + esc(t[2]) + '</span><i>' + esc(t[3]) + '</i></a>'; }).join('') + '</div>'
      + '<button type="button" class="loc" data-segloc="1">📍 Mandar minha localização para alguém</button>'
      + '<span style="font-size:12px;color:#555">Abre o WhatsApp ou outro app com o seu ponto no mapa. Bom para avisar onde você está ou pedir ajuda.</span>'
      + '<div class="bx">' + ORDEM.map(function (k) { return '<button type="button" data-segt="' + k + '" class="' + (ABERTO === k ? 'on' : '') + '">' + T[k][0] + '<span>' + (ABERTO === k ? 'Aberto −' : 'Ver cuidados +') + '</span></button>'; }).join('') + '</div>';
    if (ABERTO && T[ABERTO]) {
      var t = T[ABERTO];
      h += '<div class="tx" id="segtx"><h3>' + t[0] + '<button type="button" data-segt="' + ABERTO + '">Recolher −</button></h3><ul>' + t[1].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul><div class="fo"><b>Fonte oficial:</b>' + t[2].map(function (f) { return f[1] ? '<a href="' + f[1] + '" target="_blank" rel="noopener">' + esc(f[0]) + ' ↗</a>' : '<span>' + esc(f[0]) + '</span>'; }).join('') + '</div></div>';
    }
    h += '<p class="ob">Informação geral, resumida das orientações de órgãos públicos. Não substitui atendimento de saúde nem o guia do local. Na dúvida ou em perigo, ligue para o número de emergência.</p>';
    return h;
  }
  function desenha() { var v = document.getElementById('segv'); if (v) v.innerHTML = corpo(); }
  function abre(tema) {
    css(); ABERTO = tema && T[tema] ? tema : '';
    var v = document.getElementById('segv');
    if (!v) { v = document.createElement('div'); v.id = 'segv'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Segurança e emergência'); document.body.appendChild(v); }
    desenha(); v.scrollTop = 0;
    try { if (!(history.state && history.state.pr === 1)) history.pushState({ pr: 1 }, ''); } catch (_) {}
  }
  function fecha() { var v = document.getElementById('segv'); if (v) v.remove(); }
  function local() {
    var manda = function (txt) {
      if (navigator.share) { navigator.share({ title: 'Minha localização', text: txt }).catch(function () {}); return; }
      location.href = 'https://wa.me/?text=' + encodeURIComponent(txt);
    };
    if (!navigator.geolocation) { alert('Este aparelho não deixa usar o GPS.'); return; }
    var b = document.querySelector('[data-segloc]'); if (b) b.textContent = '📍 Pegando sua localização…';
    navigator.geolocation.getCurrentPosition(function (p) {
      if (b) b.textContent = '📍 Mandar minha localização para alguém';
      var la = p.coords.latitude.toFixed(6), lo = p.coords.longitude.toFixed(6);
      manda('Estou aqui agora: https://maps.google.com/?q=' + la + ',' + lo + ' (enviado pelo app ' + (APP === 'arena' ? 'Arena' : 'Respiro') + ')');
    }, function () {
      if (b) b.textContent = '📍 Mandar minha localização para alguém';
      alert('Não consegui pegar sua localização. Ligue o GPS (localização) do celular e permita para este app.');
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-segopen],[data-segx],[data-segt],[data-segloc]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (b.hasAttribute('data-segopen')) return abre(b.getAttribute('data-segopen'));
    if (b.hasAttribute('data-segx')) { fecha(); try { if (history.state && history.state.pr === 1) history.back(); } catch (_) {} return; }
    if (b.hasAttribute('data-segloc')) return local();
    var k = b.getAttribute('data-segt'); ABERTO = ABERTO === k ? '' : k; desenha();
    if (ABERTO) setTimeout(function () { var x = document.getElementById('segtx'); if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30);
  }, true);
  /* o Voltar do celular fecha (os apps já fecham caixas [role=dialog] pelo botão Fechar) */
  window.addEventListener('popstate', function () { setTimeout(function () { if (document.getElementById('segv') && !(history.state && history.state.pr === 1)) fecha(); }, 50); });

  /* Arena: caixinha na tela inicial, junto das outras */
  function caixinha() {
    try {
      if (APP !== 'arena') return; var g = document.querySelector('#app main .atalhos'); if (!g || g.querySelector('.seg-home')) return; css();
      var b = document.createElement('button'); b.className = 'card seg-home'; b.setAttribute('data-segopen', '');
      b.innerHTML = '<b style="font-size:17px">🛟 Segurança</b><span class="muted" style="font-size:13px">Emergência, calor, raios e cuidados no esporte</span>';
      g.appendChild(b);
    } catch (_) {}
  }
  if (APP === 'arena') { new MutationObserver(function () { caixinha(); }).observe(document.documentElement, { childList: true, subtree: true }); caixinha(); }
  window.SEG = { abre: abre, fecha: fecha };
})();
