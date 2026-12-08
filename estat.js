/* Estatísticas do mês, iguais em todos os apps: número grande, barrinhas dos últimos 6 meses e curiosidades.
   Uso: EST.init({app,nome,cor,series:[{k,t,ic,fmt,sum(mk),clicks}],curios(mk)}) e EST.open().
   Os dados ficam só no aparelho. */
(function(){
if(window.EST)return;
const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const MS3=['jan.','fev.','mar.','abr.','mai.','jun.','jul.','ago.','set.','out.','nov.','dez.'];
const DS=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
const pad=n=>String(n).padStart(2,'0');
const mkOf=d=>{if(typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d))return d.slice(0,7);d=d instanceof Date?d:new Date(d);return isNaN(d)?'':d.getFullYear()+'-'+pad(d.getMonth()+1)};
const dayOf=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const mkAdd=(mk,n)=>{const [y,m]=mk.split('-').map(Number),d=new Date(y,m-1+n,1);return mkOf(d)};
const mkNome=mk=>{const [y,m]=mk.split('-').map(Number);return MES[m-1]+' de '+y};
const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let CFG=null,KEY='est',D=null,CUR=null;
function load(){try{D=JSON.parse(localStorage.getItem(KEY)||'null')}catch(_){D=null}if(!D||typeof D!=='object')D={};D.d=D.d||{};D.h=D.h||Array(24).fill(0);D.w=D.w||Array(7).fill(0);D.c=D.c||{}}
function save(){try{const ks=Object.keys(D.d).sort();if(ks.length>400)ks.slice(0,ks.length-400).forEach(k=>delete D.d[k]);localStorage.setItem(KEY,JSON.stringify(D))}catch(_){}}
/* uso do app: dias e minutos (conta só com a tela aberta) */
let lastTick=Date.now();
function tick(){if(!D)return;const now=Date.now(),dt=Math.min(60000,now-lastTick);lastTick=now;if(document.hidden)return;const d=new Date(),k=dayOf(d);D.d[k]=(D.d[k]||0)+dt/60000;D.h[d.getHours()]+=dt/60000;D.w[d.getDay()]+=dt/60000;save()}
function count(k,n){if(!D)return;const mk=mkOf(new Date());D.c[k]=D.c[k]||{};D.c[k][mk]=(D.c[k][mk]||0)+(n||1);save()}
const fmtN=(v,f)=>{v=+v||0;if(f==='brl')return 'R$ '+v.toLocaleString('pt-BR',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2});if(f==='km')return (v<10?v.toFixed(1):Math.round(v)).toString().replace('.',',')+' km';if(f==='min'){const h=Math.floor(v/60),m=Math.round(v%60);return h?h+'h '+m+' min':m+' min'}return Math.round(v).toLocaleString('pt-BR')};
function val(s,mk){try{if(typeof s.sum==='function')return +s.sum(mk)||0}catch(_){return 0}return ((D.c[s.k]||{})[mk])||0}
function useMin(mk){return Object.keys(D.d).filter(k=>k.slice(0,7)===mk).reduce((a,k)=>a+D.d[k],0)}
function useDays(mk){return Object.keys(D.d).filter(k=>k.slice(0,7)===mk&&D.d[k]>=0.2).length}
const BUILTIN=[{k:'_dias',t:'Dias em que usou o app',ic:'📅',fmt:'n',sum:useDays},{k:'_min',t:'Tempo no app',ic:'⏱️',fmt:'min',sum:useMin}];
function bars(s,mk,cor){const L=[];for(let i=5;i>=0;i--){const m=mkAdd(mk,-i);L.push({m,v:val(s,m)})}const mx=Math.max(1,...L.map(x=>x.v));
  return `<div style="display:grid;gap:4px;justify-items:end"><div style="display:flex;justify-content:space-between;width:150px;font-size:12px;color:#667">${'<span>'+MS3[+L[0].m.slice(5)-1]+'</span><span>'+MS3[+L[5].m.slice(5)-1]+'</span>'}</div><div style="display:flex;align-items:flex-end;gap:5px;height:70px;width:150px" aria-hidden="true">${L.map((x,i)=>`<span title="${esc(MS3[+x.m.slice(5)-1]+': '+fmtN(x.v,s.fmt))}" style="flex:1;border-radius:4px 4px 0 0;background:${cor};opacity:${i===5?1:.25};height:${x.v>0?Math.max(6,Math.round(x.v/mx*70)):3}px"></span>`).join('')}</div></div>`}
function card(s,mk,cor){const v=val(s,mk),pv=val(s,mkAdd(mk,-1)),dif=v-pv;let sub='';try{sub=s.sub?s.sub(mk):''}catch(_){}
  const cmp=pv||v?(fmtN(Math.abs(dif),s.fmt)===fmtN(0,s.fmt)?'igual ao mês anterior':(dif>0?'▲ ':'▼ ')+fmtN(Math.abs(dif),s.fmt)+(dif>0?' a mais':' a menos')+' que o mês anterior'):'';
  return `<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:16px 0;border-bottom:1px solid rgba(0,0,0,.08)"><div style="display:grid;gap:6px;min-width:0"><span style="justify-self:start;display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:8px;background:${cor}22;font-size:14px;font-weight:600">${s.ic||'•'} ${esc(s.t)}</span><b style="font-size:28px;line-height:1.1">${fmtN(v,s.fmt)}</b>${sub?`<span style="font-size:13.5px;color:#556">${esc(sub)}</span>`:''}${cmp?`<span style="font-size:12.5px;color:#667">${esc(cmp)}</span>`:''}</div>${bars(s,mk,cor)}</div>`}
function curios(mk){const L=[];try{if(CFG.curios)L.push(...(CFG.curios(mk)||[]))}catch(_){}
  const h=D.h.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v)[0];if(h&&h.v>2){const i=h.i;L.push('Você costuma usar o app '+(i<6?'de madrugada':i<12?'de manhã':i<18?'à tarde':'à noite')+', perto das '+i+'h.')}
  const w=D.w.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v)[0];if(w&&w.v>2)L.push('O dia da semana em que você mais usa é '+DS[w.i]+'.');
  const all=[...(CFG.series||[])];all.filter(vis).forEach(s=>{let best=null;for(let i=0;i<12;i++){const m=mkAdd(mk,-i),v=val(s,m);if(v>0&&(!best||v>best.v))best={m,v}}if(best&&best.v>0&&best.m!==mk)L.push('Seu recorde em “'+s.t+'” foi em '+mkNome(best.m)+': '+fmtN(best.v,s.fmt)+'.')});
  return L.slice(0,6)}
const PF=()=>{D.pf=D.pf||{h:{},nt:1,cu:1,us:1};return D.pf};
const vis=s=>!PF().h[s.k];
function prefs(cor){const p=PF(),all=[...(CFG.series||[]),...BUILTIN],ck=(attr,on,txt)=>`<label style="display:flex;align-items:center;gap:10px;min-height:44px;font-size:15px;cursor:pointer"><input type="checkbox" ${attr} ${on?'checked':''} style="width:22px;height:22px;accent-color:${cor}"> ${txt}</label>`;
  return `<details style="margin-top:22px;border:1px solid rgba(0,0,0,.12);border-radius:14px;padding:4px 14px" ${CUR_PREF?'open':''} data-estpd="1"><style>#estov details[data-estpd]>summary{list-style:none}#estov details[data-estpd]>summary::-webkit-details-marker{display:none}#estov details[data-estpd]>summary::before{content:"+";font-weight:800;font-size:1.3em;width:1.2ch;margin-right:8px}#estov details[data-estpd][open]>summary::before{content:"−"}#estov details[data-estpd]>summary::after{display:none!important;content:none!important}</style><summary style="cursor:pointer;min-height:48px;display:flex;align-items:center;font-weight:700;font-size:16px">⚙️ Escolher o que ver</summary><div style="display:grid;gap:2px;padding-bottom:10px">
  <span style="font-size:13.5px;color:#556;margin:4px 0">Marque só o que você quer acompanhar. Você pode mudar quando quiser.</span>
  ${all.map(s=>ck(`data-estpv="${esc(s.k)}"`,vis(s),(s.ic||'')+' '+esc(s.t))).join('')}
  <hr style="border:0;border-top:1px solid rgba(0,0,0,.1);width:100%;margin:8px 0">
  ${ck('data-estpo="cu"',p.cu,'💡 Mostrar curiosidades')}</div></details>`}
let CUR_PREF=0;
function view(){const mk=CUR,cor=CFG.cor||'#2457d6',now=mkOf(new Date());
  const ser=(CFG.series||[]).filter(vis),bi=BUILTIN.filter(vis);
  return `<div style="position:sticky;top:0;background:#fff;padding:calc(12px + env(safe-area-inset-top)) 16px 8px;display:flex;align-items:center;justify-content:space-between;gap:8px;z-index:1;border-bottom:1px solid rgba(0,0,0,.06)"><b style="font-size:22px">📊 Suas estatísticas</b><button type="button" data-estx="1" style="min-height:44px;padding:0 18px;border-radius:999px;border:1.5px solid ${cor};background:#fff;color:#111;font:inherit;font-weight:700;cursor:pointer">Fechar</button></div>
  <div style="padding:0 16px 32px;display:grid;gap:4px;max-width:640px;margin:0 auto">
  <div style="display:flex;align-items:center;justify-content:space-between;margin:14px 0 4px"><button type="button" data-estm="-1" aria-label="Mês anterior" style="min-width:48px;min-height:48px;border:0;background:none;font-size:26px;cursor:pointer">‹</button><b style="font-size:19px">${mkNome(mk)}</b><button type="button" data-estm="1" aria-label="Próximo mês" ${mk>=now?'disabled style="opacity:.25;min-width:48px;min-height:48px;border:0;background:none;font-size:26px"':'style="min-width:48px;min-height:48px;border:0;background:none;font-size:26px;cursor:pointer"'}>›</button></div>
  ${ser.length?`<h3 style="margin:14px 0 0;font-size:19px">${esc(CFG.titulo||'No '+(CFG.nome||'app'))}</h3>${ser.map(s=>card(s,mk,s.cor||cor)).join('')}`:''}
  ${bi.length?`<h3 style="margin:22px 0 0;font-size:19px">Seu uso do app</h3>${bi.map(s=>card(s,mk,'#7a7f8c')).join('')}`:''}${!ser.length&&!bi.length?'<p style="font-size:15px;color:#556;margin:18px 0">Você escondeu todos os números. Marque o que quer ver em “Escolher o que ver”, logo abaixo.</p>':''}
  ${(()=>{const c=PF().cu?curios(mk):[];return c.length?`<h3 style="margin:22px 0 6px;font-size:19px">💡 Curiosidades</h3><ul style="margin:0;padding-left:20px;display:grid;gap:8px;font-size:15px">${c.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''})()}
  <button type="button" data-estsh="1" style="margin-top:22px;min-height:50px;border-radius:14px;border:0;background:${cor};color:#fff;font:inherit;font-weight:800;font-size:16px;cursor:pointer">📤 Compartilhar meu resumo de ${esc(MES[+mk.slice(5)-1])}</button>
  ${prefs(cor)}
  <p style="font-size:12.5px;color:#778;margin-top:20px">Estes números ficam só neste aparelho e servem para você acompanhar o seu mês. Contam a partir do dia em que as estatísticas foram ligadas.</p></div>`}
function open(){if(!CFG)return;tick();CUR=CUR||mkOf(new Date());let o=document.getElementById('estov');if(!o){o=document.createElement('div');o.id='estov';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Suas estatísticas');o.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#fff;color:#111;overflow:auto;-webkit-overflow-scrolling:touch;font-family:inherit';document.body.appendChild(o);document.documentElement.style.overflow='hidden'}o.innerHTML=view()}
function close(){const o=document.getElementById('estov');if(o)o.remove();document.documentElement.style.overflow='';CUR=null}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-estx],[data-estm],[data-estopen]');if(b){e.preventDefault();e.stopPropagation();if(b.dataset.estx)return close();if(b.dataset.estopen){const sh=b.closest('[role=dialog]');if(sh&&sh.id!=='estov'){const f=[...sh.querySelectorAll('button')].find(x=>/^Fechar$/.test(x.textContent.trim()));if(f)f.click();else sh.remove()}return open()}const n=+b.dataset.estm,now=mkOf(new Date()),m=mkAdd(CUR,n);if(m<=now){CUR=m;open()}return}
  if(!CFG)return;(CFG.series||[]).forEach(s=>{if(s.clicks&&e.target.closest&&e.target.closest(s.clicks))count(s.k)})},true);
document.addEventListener('change',e=>{const i=e.target;if(!i||!i.closest||!i.closest('#estov'))return;const p=PF();
  if(i.dataset.estpv){if(i.checked)delete p.h[i.dataset.estpv];else p.h[i.dataset.estpv]=1}else if(i.dataset.estpo){p[i.dataset.estpo]=i.checked?1:0}else return;
  save();CUR_PREF=1;const o=document.getElementById('estov'),y=o?o.scrollTop:0;open();if(o)o.scrollTop=y;CUR_PREF=0},true);
/* imagem do resumo para mandar no WhatsApp ou postar */
function shareImg(){const mk=CUR||mkOf(new Date()),cor=CFG.cor||'#2457d6',W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  x.fillStyle='#ffffff';x.fillRect(0,0,W,H);x.fillStyle=cor;x.fillRect(0,0,W,250);
  x.fillStyle='#fff';x.font='bold 64px sans-serif';x.fillText(CFG.nome||'Meu app',70,120);x.font='44px sans-serif';x.fillText('Meu resumo de '+mkNome(mk),70,195);
  const L=[...(CFG.series||[]),...BUILTIN].filter(vis).map(s=>({s,v:val(s,mk)})).filter(o=>o.v>0).slice(0,5);
  let y=330;if(!L.length){x.fillStyle='#333';x.font='46px sans-serif';x.fillText('Comecei a usar este mês!',70,y+40);y+=120}
  L.forEach(o=>{x.fillStyle='#555';x.font='40px sans-serif';x.fillText((o.s.ic||'')+' '+o.s.t,70,y+40);x.fillStyle='#111';x.font='bold 84px sans-serif';x.fillText(fmtN(o.v,o.s.fmt),70,y+135);
    const B=[];for(let i=5;i>=0;i--)B.push(val(o.s,mkAdd(mk,-i)));const mx=Math.max(1,...B);B.forEach((v,i)=>{const h=v>0?Math.max(8,v/mx*110):4;x.globalAlpha=i===5?1:.25;x.fillStyle=cor;x.fillRect(700+i*55,y+150-h,42,h)});x.globalAlpha=1;y+=200});
  x.fillStyle='#888';x.font='34px sans-serif';x.fillText((CFG.url||location.host+location.pathname).replace(/^https?:\/\//,'').replace(/\/index\.html$/,''),70,H-60);
  return new Promise(ok=>c.toBlob(ok,'image/png'))}
async function share(){try{const b=await shareImg(),f=new File([b],'meu-resumo.png',{type:'image/png'}),txt='Meu resumo de '+mkNome(CUR||mkOf(new Date()))+' no '+(CFG.nome||'app')+' 📊 '+(CFG.url||location.href.split('#')[0]);
  if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text:txt});return}
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='meu-resumo.png';document.body.appendChild(a);a.click();a.remove();try{await navigator.clipboard.writeText(txt)}catch(_){}}catch(e){if(!(e&&e.name==='AbortError'))alert('Não consegui gerar a imagem agora.')}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-estsh],[data-estnv],[data-estnx]');if(!b)return;e.preventDefault();e.stopPropagation();
  if(b.dataset.estsh)return share();const n=document.getElementById('estnote');if(n)n.remove();if(b.dataset.estnv){CUR=b.dataset.estnv;open()}},true);
/* aviso: no primeiro acesso do mês, o resumo do mês anterior está pronto */
function notice(){try{const now=mkOf(new Date()),prev=mkAdd(now,-1);if(D.seen===now)return;if(useDays(prev)<1){D.seen=now;save();return}
  D.seen=now;save();const cor=CFG.cor||'#2457d6',n=document.createElement('div');n.id='estnote';n.setAttribute('role','status');
  n.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:99980;max-width:520px;margin:0 auto;background:#fff;color:#111;border-radius:18px;box-shadow:0 12px 40px rgba(0,0,0,.25);border:2px solid '+cor+';padding:14px 16px;display:grid;gap:10px';
  n.innerHTML=`<b style="font-size:17px">📊 Seu resumo de ${esc(MES[+prev.slice(5)-1])} está pronto</b><span style="font-size:14.5px;color:#445">Veja quanto você usou o ${esc(CFG.nome||'app')} no mês e compare com os anteriores.</span><div style="display:flex;gap:8px"><button type="button" data-estnv="${prev}" style="flex:1;min-height:46px;border-radius:12px;border:0;background:${cor};color:#fff;font:inherit;font-weight:800;cursor:pointer">Ver meu resumo</button><button type="button" data-estnx="1" style="min-height:46px;padding:0 16px;border-radius:12px;border:1.5px solid #ccd;background:#fff;font:inherit;font-weight:700;cursor:pointer">Fechar</button></div>`;
  document.body.appendChild(n)}catch(_){}}
/* botão no quadro do perfil (boneco do topo) */
const BTN=()=>`<button type="button" data-estopen="1" style="min-height:46px;border-radius:12px;border:1.5px solid ${(CFG&&CFG.cor)||'#2457d6'};background:#fff;color:#111;font:inherit;font-weight:700;cursor:pointer;width:100%">📊 Minhas estatísticas</button>`;
function inject(root){try{if(!CFG||!root||!root.querySelectorAll)return;if(root.querySelector('[data-estopen]'))return;if(!/Mostrar minha foto/i.test(root.textContent||''))return;const sair=[...root.querySelectorAll('button')].find(b=>/^Sair/.test(b.textContent.trim()));if(!sair)return;const t=document.createElement('div');t.innerHTML=BTN();sair.parentNode.insertBefore(t.firstElementChild,sair)}catch(_){}}
function antes(){try{if(!CFG||!CFG.antes)return;document.querySelectorAll(CFG.antes).forEach(el=>{const p=el.parentNode;if(!p||p.querySelector(':scope>[data-estopen]'))return;const t=document.createElement('div');t.innerHTML=BTN();p.insertBefore(t.firstElementChild,el)})}catch(_){}}
new MutationObserver(ms=>{ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1){inject(n);if(n.parentElement)inject(n.parentElement)}}));antes()}).observe(document.documentElement,{childList:true,subtree:true});
window.EST={init(c){CFG=c;KEY='est_'+(c.app||'app');load();lastTick=Date.now();if(!window.__estT){window.__estT=setInterval(tick,30000);document.addEventListener('visibilitychange',()=>{if(document.hidden)tick();else lastTick=Date.now()});addEventListener('pagehide',tick)}setTimeout(notice,4000)},open,close,count,mkOf,mkAdd,btn:BTN,
  /* soma valores de uma lista por mês: L = itens, data(x) e valor(x) */
  soma(L,mk,data,valor){let t=0;(L||[]).forEach(x=>{try{if(mkOf(data(x))===mk)t+=valor?(+valor(x)||0):1}catch(_){}});return t}};
})();
