<script>
/* __dia2: Lista do dia a dia mais segura (cópia no aparelho e na nuvem), PDF, e voz contínua
   (a lista e as paradas do Roteiro entram falando, o campo se limpa sozinho). */
(()=>{
if(window.__dia2)return;window.__dia2=1;
const K='ab_dia';
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const ld=()=>{try{const a=JSON.parse(localStorage.getItem(K)||'[]');return Array.isArray(a)?a:[]}catch(_){return[]}};
const sv=a=>{try{localStorage.setItem(K,JSON.stringify(a.slice(0,200)))}catch(_){}};
const FIM=/^(pronto|terminei|acabou|acabei|fim|so isso|e so|chega|parar|nada mais|mais nada|obrigad)/;
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
/* ---------- cópia de segurança: aparelho (IndexedDB) e nuvem (quando está logado) ---------- */
const idb=()=>new Promise(ok=>{try{const r=indexedDB.open('ab_dia_db',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)}catch(_){ok(null)}});
const idbSet=async v=>{const d=await idb();if(!d)return;try{d.transaction('kv','readwrite').objectStore('kv').put(v,'lista')}catch(_){}};
const idbGet=async()=>{const d=await idb();if(!d)return null;return new Promise(ok=>{try{const q=d.transaction('kv').objectStore('kv').get('lista');q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null)}catch(_){ok(null)}})};
const logado=()=>{try{return !!(window.IA_AUTH&&IA_AUTH.logado&&IA_AUTH.logado())}catch(_){return false}};
const nuvemDoc=async()=>{try{if(!logado()||!window.claude)return null;const db=await claude.use('db');const u=window.IA_NUVEM_UID;if(!db||!u)return null;return db.doc('data/users/'+u+'/lista-dia')}catch(_){return null}};
let ultimo=null,tn=null;
async function espelha(){const s=localStorage.getItem(K);if(s===null||s===ultimo)return;ultimo=s;let a=[];try{a=JSON.parse(s)||[]}catch(_){}
 const o={itens:a,em:Date.now()};idbSet(o);
 clearTimeout(tn);tn=setTimeout(async()=>{const d=await nuvemDoc();if(d)try{await d.set(o)}catch(_){}},1500)}
async function restaura(){
 let tinha=false;try{tinha=localStorage.getItem(K)!==null}catch(_){return}
 if(tinha){ultimo=localStorage.getItem(K);return}
 let b=null;try{const d=await nuvemDoc();if(d){const x=await d.get();if(x.exists)b=x.data()}}catch(_){}
 if(!b||!(b.itens||[]).length){const i=await idbGet();if(i&&(i.itens||[]).length)b=i}
 if(b&&(b.itens||[]).length&&localStorage.getItem(K)===null){sv(b.itens);ultimo=localStorage.getItem(K);try{render()}catch(_){}toast('Sua lista do dia a dia voltou ('+b.itens.length+' itens).')}
 else ultimo=localStorage.getItem(K)}
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(_){}
setTimeout(restaura,1800);let jaLogou=logado();
setInterval(()=>{espelha();const l=logado();if(l&&!jaLogou){jaLogou=true;restaura()}if(!l)jaLogou=false},1500);
/* ---------- PDF (sem biblioteca) ---------- */
function pdf(linhas,titulo,sub){
 const W=595,H=842,M=50,LH=22,A=Math.floor((H-2*M-70)/LH),B=Math.floor((H-2*M)/LH);
 const enc=s=>{s=String(s).replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[–—]/g,'-').replace(/…/g,'...');let o='';for(const ch of s){o+=ch.charCodeAt(0)<256?ch:'?'}return o.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)')};
 const pg=[];let i=0;pg.push(linhas.slice(0,A));i=A;while(i<linhas.length){pg.push(linhas.slice(i,i+B));i+=B}
 const objs=[];objs[1]='<< /Type /Catalog /Pages 2 0 R >>';objs[3]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
 const kids=[];
 pg.forEach((L,k)=>{let c='',y=H-M;if(k===0){c+='BT /F1 20 Tf '+M+' '+(y-8)+' Td ('+enc(titulo)+') Tj ET\n';c+='BT /F1 11 Tf '+M+' '+(y-30)+' Td ('+enc(sub)+') Tj ET\n';y-=70}
  L.forEach(t=>{c+=M+' '+(y-12)+' 11 11 re S\n';c+='BT /F1 13 Tf '+(M+20)+' '+(y-10)+' Td ('+enc(t)+') Tj ET\n';y-=LH});
  const ci=4+2*k,pi=5+2*k;objs[ci]='<< /Length '+c.length+' >>\nstream\n'+c+'endstream';objs[pi]='<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 3 0 R >> >> /Contents '+ci+' 0 R >>';kids.push(pi+' 0 R')});
 objs[2]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pg.length+' >>';
 let out='%PDF-1.4\n',off=[0];for(let n=1;n<objs.length;n++){off[n]=out.length;out+=n+' 0 obj\n'+objs[n]+'\nendobj\n'}
 const xr=out.length;out+='xref\n0 '+objs.length+'\n0000000000 65535 f \n';for(let n=1;n<objs.length;n++)out+=String(off[n]).padStart(10,'0')+' 00000 n \n';
 out+='trailer\n<< /Size '+objs.length+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF';
 const u=new Uint8Array(out.length);for(let n=0;n<out.length;n++)u[n]=out.charCodeAt(n)&255;return u}
async function salvaPdf(){const A=ld();if(!A.length)return toast('A lista está vazia.');
 const d=new Date(),dt=d.toLocaleDateString('pt-BR')+' às '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
 const f=new File([pdf(A.map(x=>x.t+(x.ok?' (comprado)':'')),'Lista do dia a dia','Atualizada em '+dt+' · '+A.length+(A.length>1?' itens':' item'))],'Lista-do-dia-a-dia.pdf',{type:'application/pdf'});
 try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Lista do dia a dia'});toast('PDF pronto.');return}}catch(e){if(e&&e.name==='AbortError')return}
 const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download='Lista-do-dia-a-dia.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('PDF salvo em Downloads.')}
window.__diaPdf=pdf;
/* ---------- lista por voz ---------- */
function addItens(t){const A=ld();String(t||'').replace(/^(anota|anotar|adiciona|adicionar|coloca|colocar|inclui|incluir|poe|põe)\s+/i,'').split(/\n|;|,|\s+e\s+/i).map(x=>x.trim().replace(/[.!?]+$/,'')).filter(x=>x.length>1).forEach(x=>{x=cap(x).slice(0,60);if(!A.some(y=>y.t.toLowerCase()===x.toLowerCase()))A.push({id:'d'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),t:x})});sv(A)}
function troca(){const bx=document.getElementById('diabx'),i=document.getElementById('dia-i');if(!bx||!i||typeof window.diaBox!=='function')return;
 const t=document.createElement('div');t.innerHTML=window.diaBox();const nb=t.firstElementChild,nr=nb&&nb.querySelector('.row'),kr=i.closest('.row');if(!nr||!kr)return;const dst=kr.parentNode;
 while(kr.nextSibling)kr.nextSibling.remove();while(nr.nextSibling)dst.appendChild(nr.nextSibling)}
function paraMic(){const v=document.getElementById('vozf');if(v&&v.classList.contains('on'))v.click()}
const prev=window.VOZ_LISTA;
window.VOZ_LISTA=function(el,t){
 const id=el&&el.id;
 if(id==='dz-i'){if(FIM.test(norm(t))){paraMic();return}addItens(t);pintaPainel();pill();return}
 if(id==='dia-i'){if(FIM.test(norm(t))){paraMic();return}addItens(t);troca();return}
 if(id==='parq'&&typeof window.parStop==='function'){if(FIM.test(norm(t))){paraMic();return}
  const L=String(t).replace(/^(preciso ir|tenho que ir|quero ir|vou|ir)\s+/i,'').split(/\n|;|,|\s+e depois\s+|\s+depois\s+/i).map(x=>x.trim().replace(/[.!?]+$/,'').replace(/^(no|na|nos|nas|em|ao|à|pelo|pela)\s+/i,'')).filter(x=>x.length>1);
  if(L.length){L.forEach(x=>window.parStop(x));try{render()}catch(_){}}return}
 if(typeof prev==='function')return prev(el,t)};
/* microfone do próprio campo: usa o mesmo modo contínuo */
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-diamic],[data-diapdf],[data-diatk],[data-diaclk],[data-diago],[data-dzx],[data-dzadd],[data-dzmic],[data-dzp]');if(!b){if(e.target&&e.target.id==='dz')fechaPainel();return}e.preventDefault();e.stopImmediatePropagation();
 if(b.dataset.diapdf){salvaPdf();return}
 if(b.dataset.diatk){marca1(b.dataset.diatk);return}
 if(b.dataset.diaclk){tiraComprados();return}
 if(b.dataset.diago){vaiMercado();return}
 if(b.dataset.dzp){abrePainel();return}
 if(b.dataset.dzx){fechaPainel();return}
 if(b.dataset.dzadd){const i=document.getElementById('dz-i');if(!i||!i.value.trim())return toast('Digite ou fale o item.');addItens(i.value);i.value='';pintaPainel();pill();troca();const x=document.getElementById('dz-i');if(x)x.focus();return}
 if(b.dataset.dzmic){const i=document.getElementById('dz-i');if(!i)return;i.focus();setTimeout(()=>{const v=document.getElementById('vozf');if(v&&v.style.display!=='none')v.click();else toast('Este aparelho não deixa o app ouvir. Use o microfone do teclado.')},120);return}
 const i=document.getElementById('dia-i');if(!i)return;i.focus();
 setTimeout(()=>{const v=document.getElementById('vozf');if(v&&v.style.display!=='none')v.click();else toast('Este aparelho não deixa o app ouvir. Use o microfone do teclado.')},120)},true);
/* marca os campos que aceitam voz contínua */
function marca(){const p=document.getElementById('parq');if(p&&!p.hasAttribute('data-voz-lista'))p.setAttribute('data-voz-lista','1');const i=document.getElementById('dia-i');if(i&&!i.hasAttribute('data-voz-lista'))i.setAttribute('data-voz-lista','1')}
let q=null;new MutationObserver(()=>{if(q)return;q=setTimeout(()=>{q=null;marca()},250)}).observe(document.body,{childList:true,subtree:true});marca();
/* caixa da lista: aviso do microfone e botão de PDF */
const o=window.diaBox;
if(typeof o==='function')window.diaBox=function(){let h=o.apply(this,arguments);
 h=h.replace('<div class="row" style="flex-wrap:nowrap;gap:6px"><input id="dia-i"','<span class="m">🎤 Toque no microfone e vá falando: cada item entra na lista sozinho. Diga “pronto” para parar.</span><div class="row" style="flex-wrap:nowrap;gap:6px"><input id="dia-i" data-voz-lista="1"');
 if(h.includes('data-diaclr'))h=h.replace('<button type="button" class="chip" data-diaclr','<button type="button" class="chip" data-diapdf="1">📄 Salvar a lista em PDF</button>\n<button type="button" class="chip" data-diaclr');
 return ticks(h)};

/* ---------- marcar o que já comprou, atalho e painel da lista ---------- */
const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
function ticks(h){const A=ld();if(!A.length)return h;const t=document.createElement('div');t.innerHTML=h;
 const ok=new Map(A.map(x=>[x.id,!!x.ok])),dels=[...t.querySelectorAll('[data-diadel]')];if(!dels.length)return h;
 const rows=dels.map(d=>({row:d.closest('.row'),id:d.dataset.diadel})).filter(r=>r.row),lista=rows[0]&&rows[0].row.parentNode;if(!lista)return h;
 rows.forEach(r=>{const on=ok.get(r.id),sp=r.row.querySelector('span'),b=document.createElement('button');b.type='button';b.className='chip';b.dataset.diatk=r.id;b.setAttribute('aria-pressed',on?'true':'false');b.setAttribute('aria-label',(on?'Desmarcar ':'Marcar como comprado: ')+(sp?sp.textContent:''));b.style.cssText='flex:none;min-width:44px;min-height:44px;font-size:20px;padding:0';b.textContent=on?'✅':'⬜';r.row.insertBefore(b,r.row.firstChild);if(on&&sp){sp.style.textDecoration='line-through';sp.style.opacity='.55'}});
 rows.filter(r=>ok.get(r.id)).forEach(r=>lista.appendChild(r.row));
 const nOk=A.filter(x=>x.ok).length,pend=A.length-nOk,c=document.createElement('div');c.className='m';c.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap';c.innerHTML='<b>Faltam '+pend+'</b> · ✅ '+nOk+' comprado'+(nOk===1?'':'s')+(nOk?' <button type="button" class="chip" data-diaclk="1">🧹 Tirar os comprados</button>':'');lista.parentNode.insertBefore(c,lista);
 const g=t.querySelector('[data-diago]');if(g)g.textContent='🛒 Vou ao mercado agora ('+pend+(pend===1?' item':' itens')+')';
 return t.innerHTML}
function marca1(id){const A=ld();const x=A.find(y=>y.id===id);if(!x)return;x.ok=x.ok?0:1;if(!x.ok)delete x.ok;sv(A);troca();pintaPainel();pill()}
function tiraComprados(){sv(ld().filter(x=>!x.ok));troca();pintaPainel();pill();toast('Comprados tirados da lista.')}
function vaiMercado(){fechaPainel();const P=ld().filter(x=>!x.ok);if(!P.length)return toast('Tudo já foi comprado. Nada para levar ao mercado.');
 const txt=P.map(x=>x.t).join('\n'),cur=String(mem.lt||'').trim();mem.lt=cur&&cur!==txt?cur+'\n'+txt:txt;try{localStorage.setItem('ab_lt',mem.lt)}catch(_){}
 const ta=document.getElementById('lt');if(ta)ta.value=mem.lt;const a=document.querySelector('[data-analisar]');if(a)a.click();else toast('Abra a aba Roteiro para montar a rota.')}
function fechaPainel(){const d=document.getElementById('dz');if(d)d.remove();pill()}
function abrePainel(){if(document.getElementById('dz'))return;const d=document.createElement('div');d.id='dz';d.setAttribute('role','dialog');d.setAttribute('aria-label','Minha lista do dia a dia');d.style.cssText='position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.4);display:flex;align-items:flex-end';document.body.appendChild(d);pintaPainel();pill();try{if(!(history.state&&history.state.pr===1))history.pushState({pr:1},'')}catch(_){}}
function pintaPainel(){const d=document.getElementById('dz');if(!d)return;const A=ld(),ord=A.filter(x=>!x.ok).concat(A.filter(x=>x.ok)),nOk=A.length-A.filter(x=>!x.ok).length,pend=A.length-nOk,v=(document.getElementById('dz-i')||{}).value||'',foco=document.activeElement&&document.activeElement.id==='dz-i';
 d.innerHTML='<div style="background:var(--card,#fff);color:var(--ink,#111);width:100%;max-height:86vh;overflow:auto;border-radius:20px 20px 0 0;padding:14px 14px calc(16px + env(safe-area-inset-bottom));display:grid;gap:10px;box-shadow:0 -8px 30px rgba(0,0,0,.25)">'
 +'<div class="row sp" style="flex-wrap:nowrap"><b style="font-size:18px">📅 Minha lista do dia a dia</b><button type="button" class="btn ghost" data-dzx="1" style="width:auto;min-height:44px">Fechar</button></div>'
 +'<div class="m" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>Faltam '+pend+'</b> · ✅ '+nOk+' comprado'+(nOk===1?'':'s')+(nOk?' <button type="button" class="chip" data-diaclk="1">🧹 Tirar os comprados</button>':'')+'</div>'
 +'<div class="row" style="flex-wrap:nowrap;gap:6px"><input id="dz-i" data-voz-lista="1" placeholder="Adicionar item" aria-label="Adicionar item à lista" autocomplete="off" style="flex:1;min-width:0"><button type="button" class="chip" data-dzmic="1" aria-label="Falar o item" style="flex:none">🎤</button><button type="button" class="btn" data-dzadd="1" style="flex:none;width:auto">Adicionar</button></div>'
 +(A.length?'<div style="display:grid;gap:6px">'+ord.map(x=>'<div class="row sp" style="flex-wrap:nowrap;border:1px solid var(--line,#ddd);border-radius:12px;padding:4px 10px"><button type="button" class="chip" data-diatk="'+E(x.id)+'" aria-pressed="'+(x.ok?'true':'false')+'" aria-label="'+(x.ok?'Desmarcar ':'Marcar como comprado: ')+E(x.t)+'" style="flex:none;min-width:44px;min-height:44px;font-size:20px;padding:0">'+(x.ok?'✅':'⬜')+'</button><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;'+(x.ok?'text-decoration:line-through;opacity:.55':'')+'">'+E(x.t)+'</span><button type="button" class="chip" data-diadel="'+E(x.id)+'" aria-label="Tirar '+E(x.t)+' da lista" style="flex:none">🗑</button></div>').join('')+'</div>':'<span class="m">A lista está vazia.</span>')
 +'<button type="button" class="btn acc" data-diago="1" style="font-size:17px;min-height:52px">🛒 Vou ao mercado agora ('+pend+(pend===1?' item':' itens')+')</button></div>';
 const i=document.getElementById('dz-i');if(i&&v)i.value=v;if(i&&foco)i.focus()}
function pill(){let p=document.getElementById('dzp');const A=ld(),pend=A.filter(x=>!x.ok).length;
 if(!A.length||document.getElementById('dz')){if(p)p.remove();return}
 if(!p){p=document.createElement('button');p.id='dzp';p.type='button';p.dataset.dzp='1';p.style.cssText='position:fixed;left:12px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:55;min-height:44px;padding:0 14px;border-radius:999px;border:0;background:var(--pri,#0F7B4F);color:#fff;font:700 14px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.28)';document.body.appendChild(p)}
 const t=pend?'📅 Lista: faltam '+pend:'📅 Lista ✅ tudo comprado';if(p.textContent!==t)p.textContent=t}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='dz-i'){e.preventDefault();const b=document.querySelector('[data-dzadd]');if(b)b.click()}},true);
setInterval(()=>{pill();const d=document.getElementById('dz');if(d&&!d.contains(document.activeElement)&&d.dataset.n!==String(ld().length)){d.dataset.n=ld().length;pintaPainel()}},1000);pill();

/* microfone grande no Roteiro > Suas paradas: continua ouvindo o próximo lugar */
const oA=window.VOZ_ACAO;
function prox(){if(!(typeof mem!=='undefined'&&mem.tab==='plan'&&mem.rt==='par')||typeof window.VOZ_OUVIR!=='function')return;
 window.VOZ_OUVIR(t=>{if(FIM.test(norm(t)))return 'Pronto! Veja o melhor caminho logo abaixo.';return window.VOZ_ACAO(t)},'Fale o próximo lugar (ou “pronto”)')}
if(typeof oA==='function')window.VOZ_ACAO=function(texto){const r=oA.apply(this,arguments);try{if(typeof r==='string'&&/parada\(s\)/.test(r))setTimeout(prox,1300)}catch(_){}return r};
})();
</script>
</body>
