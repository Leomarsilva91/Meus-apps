/* Lixeira de 6 meses: o que a pessoa (ou o administrador) apaga some do app para todos,
   mas uma cópia fica guardada no registro da pessoa (lix/{uid}), que só ela e o administrador podem ler.
   Depois de 6 meses a cópia é apagada de vez, a não ser que tenha denúncia ou pedido da Justiça (guardar:1).
   Marco Civil da Internet, art. 15. Uso: LIX.put(db, uid, {app, tipo, itens:[...], por:'dono'|'admin', den}) */
(function(){
if(window.LIX)return;
const SEIS=183*864e5,MAXB=850000;
function limpa(o){try{return JSON.parse(JSON.stringify(o,(k,v)=>typeof v==='string'&&v.length>150000?'[arquivo grande retirado]':v))}catch(_){return null}}
async function put(db,uid,o){try{if(!db||!uid||!o)return false;const ref=db.collection('lix').doc(String(uid));let cur={};try{const d=await ref.get();cur=d.exists?(d.data()||{}):{}}catch(_){}
  const now=Date.now();let L=(cur.L||[]).filter(x=>x&&(x.guardar||x.den||now-(x.t||0)<SEIS));
  (o.itens||[]).forEach(it=>{const c=limpa(it);if(c)L.push({t:now,app:o.app||'',tipo:o.tipo||'',por:o.por||'dono',den:o.den?1:0,item:c})});
  while(L.length>1&&JSON.stringify(L).length>MAXB){const i=L.findIndex(x=>!x.guardar&&!x.den);if(i<0)break;L.splice(i,1)}
  await ref.set({L,at:now});return true}catch(_){return false}}
window.LIX={put};
})();
