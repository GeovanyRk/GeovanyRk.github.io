/* OWNER CONTROL: production module. Feature flags are set only by mi-geoarmy.html after backend activation. */
(() => {
'use strict';
const client=window.GeoArmyAccount?.client;
if(!client)return;
const wallet=window.GEOARMY_OWNER_WALLET_ENABLED===true;
const recovery=wallet&&window.GEOARMY_OWNER_WALLET_RECOVERY_ENABLED===true;
const vps=window.GEOARMY_OWNER_VPS_ENABLED===true;
const api='https://geoarmy.duckdns.org/api/owner/v1';
let generation=0,uid=null,pending=null,busy=false,auxBusy=false;
const root=document.createElement('section');
root.hidden=true;root.setAttribute('aria-label','Owner Control');
root.style.cssText='max-width:960px;margin:24px auto;padding:24px;border:1px solid #927339;border-radius:18px;background:linear-gradient(135deg,#191711,#101116);color:#f9efd6;box-shadow:0 16px 40px #0005';
root.innerHTML=`<style>
[data-ga-owner] label{display:block;margin:8px 0}
[data-ga-owner] input,[data-ga-owner] select{display:block;box-sizing:border-box;width:100%;padding:10px;border:1px solid #777;border-radius:8px;background:#232329;color:#fff}
[data-ga-owner] button{padding:10px 14px;border:1px solid #aa884c;border-radius:8px;background:#d9b763;color:#15120a;font-weight:700;cursor:pointer;margin:4px 4px 4px 0}
[data-ga-owner] button:disabled{opacity:.5;cursor:default}
[data-ga-owner] pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;max-height:260px;overflow:auto}
[data-ga-owner] [hidden]{display:none!important}
</style><div data-ga-owner>
<div style="color:#d9b763;font-size:12px;letter-spacing:.16em">GEO ARMY • PROPIETARIO</div>
<h2 style="color:#f8df99">♛ OWNER CONTROL</h2><p>Ajustes exclusivos, auditados y separados de las competiciones.</p>
<p data-resources role="status"></p>
<form style="max-width:640px">
<label>Control<select name="action"><option value="set_xp">Establecer XP</option><option value="set_streak">Establecer racha protegida</option></select></label>
<label data-currency hidden>Moneda<select name="currency"><option value="GCOIN">G-Coins</option><option value="VBUCKS">V-Bucks</option><option value="OWCOINS">OWCoins</option><option value="PAYPAL_USD">PayPal USD</option><option value="TWITCH_SUB">Twitch Sub</option></select></label>
<label data-value>Valor<input name="value" type="number" min="0" max="1000000" step="1" required></label>
<label data-original hidden><span data-original-label>ID de la operación original</span><input name="original" maxlength="36" autocomplete="off"></label>
<label>Motivo<input name="reason" maxlength="300" required></label>
<button type="submit">Aplicar cambio</button><button data-retry type="button" hidden>Reintentar misma operación</button>
<p data-status role="status" aria-live="polite"></p>
</form>
<div data-vps hidden>
<hr><h3>OWNER SANDBOX</h3><p>Simulaciones sin premios reales ni consumo de oportunidades.</p>
<label>Juego<select data-game></select></label><label data-sim-action-row hidden>Acción<select data-sim-action></select></label><label data-sim-amount-row hidden>Apuesta simulada<input data-sim-amount type="number" min="10" max="100" step="1" value="10"></label>
<label data-practice-answer-row hidden>Respuesta de práctica<input data-practice-answer maxlength="256" autocomplete="off"></label><button type="button" data-play>Simular</button><button type="button" data-reset>Reiniciar simulaciones</button>
<p data-sim role="status"></p>
<hr><h3>Protecciones y actividad</h3>
<button type="button" data-refresh>Actualizar recursos</button><button type="button" data-history>Historial de puntos</button><button type="button" data-preview>Vista previa de tienda y pase</button>
<pre data-info></pre></div>
<p style="font-size:13px;color:#c5bba9">Los ajustes afectan únicamente tu cuenta y quedan registrados en auditoría. Las simulaciones no entregan premios ni consumen oportunidades reales.</p></div>`;
root.setAttribute('data-ga-owner-root','');
(document.querySelector('#mgDashboard')||document.querySelector('main')||document.body).append(root);
const $=s=>root.querySelector(s),form=$('form'),action=form.elements.action,value=form.elements.value,original=form.elements.original,submit=$('[type=submit]'),retry=$('[data-retry]'),status=$('[data-status]'),game=$('[data-game]');
const simActions={imperio:[['status','Estado'],['join','Entrar'],['recovery','Recuperar']],arena:[['train','Entrenar'],['status','Estado'],['challenge','Duelo']],atracos:[['start','Iniciar'],['join','Unirse'],['status','Estado'],['tick','Consultar resolución'],['advance','Adelantar temporizador']],forajidos:[['status','Estado'],['optin','Activar'],['optout','Salir'],['steal','Robar'],['wanted','Buscados']],expediciones:[['start','Iniciar'],['status','Estado'],['catalog','Catálogo'],['tick','Consultar resolución'],['advance','Adelantar temporizador']],tesoros:[['relics','Reliquias'],['tick','Consultar resolución']]};
function syncSim(){const sel=$('[data-sim-action]'),a=Object.hasOwn(simActions,game.value)?simActions[game.value]:[],prev=sel.value;sel.replaceChildren();for(const [v,label] of a){const o=document.createElement('option');o.value=v;o.textContent=label;sel.append(o)}if(a.some(x=>x[0]===prev))sel.value=prev;$('[data-sim-action-row]').hidden=!a.length;$('[data-sim-amount-row]').hidden=game.value!=='dados';$('[data-practice-answer-row]').hidden=game.value!=='onepiece:practice';if(game.value!=='onepiece:practice')$('[data-practice-answer]').value='';}
game.addEventListener('change',syncSim);
function option(v,label){const o=document.createElement('option');o.value=v;o.textContent=label;action.append(o)}
if(wallet)option('adjust_wallet','Añadir o retirar monedas');
if(recovery)option('recover_wallet','Recuperar débito de billetera');
if(vps){option('points_add','Añadir puntos Geo Army');option('points_remove','Retirar puntos Geo Army');option('points_set','Establecer puntos Geo Army');option('points_recover','Recuperar débito de puntos');$('[data-vps]').hidden=false;}
function sync(){const a=action.value,w=a==='adjust_wallet',r=a==='recover_wallet',p=a==='points_recover';$('[data-currency]').hidden=!w;$('[data-original]').hidden=!(r||p);original.required=r||p;original.maxLength=r?19:36;original.inputMode=r?'numeric':'text';$('[data-original-label]').textContent=r?'ID numérico de la transacción original':'UUID de la operación original';$('[data-value]').hidden=r;value.required=!r;value.min=w?'-1000000':(a==='points_add'||a==='points_remove'||p?'1':'0');value.step=w&&form.elements.currency.value==='PAYPAL_USD'?'0.01':'1';}
action.addEventListener('change',sync);form.elements.currency.addEventListener('change',sync);
function resetForm(){form.reset();sync()}
function clear(){generation++;uid=null;pending=null;busy=false;auxBusy=false;root.hidden=true;resetForm();status.textContent='';retry.hidden=true;submit.disabled=false;for(const q of ['[data-resources]','[data-info]','[data-sim]'])$(q).textContent='';game.replaceChildren();$('[data-practice-answer]').value='';syncSim();}
function current(t,u){return t===generation&&u===uid&&!!u}
async function sessionFor(u){const s=await client.auth.getSession();if(s.error||s.data?.session?.user?.id!==u)throw Error('session_changed');return s.data.session}
async function request(path,u,body){const s=await sessionFor(u);const res=await fetch(api+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+s.access_token,...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:'no-store',redirect:'error'});if(!res.ok)throw Error('http_'+res.status);return await res.json()}
async function verify(){const t=++generation;root.hidden=true;try{const s=await client.auth.getSession(),u=s.data?.session?.user?.id;if(t!==generation)return;if(s.error||!u){clear();return}const a=await client.rpc('ga_is_my_owner_v1');if(t!==generation)return;if(a.error||a.data!==true){clear();return}if(uid!==u){pending=null;busy=false;auxBusy=false;resetForm();retry.hidden=true;submit.disabled=false;status.textContent='';}uid=u;root.hidden=false;if(vps)refresh();}catch{if(t===generation)clear()}}
async function refresh(){const t=generation,u=uid;if(!u||!vps)return;try{const [p,g,h]=await Promise.all([request('/points',u),request('/sandbox/games',u),request('/protections',u)]);if(!current(t,u))return;$('[data-resources]').textContent='Puntos Geo Army: '+(Number.isSafeInteger(p.points)?p.points:'No disponible');const prev=game.value;game.replaceChildren();for(const name of Array.isArray(g.games)?g.games:[]){if(typeof name!=='string')continue;const o=document.createElement('option');o.value=name;o.textContent=name;game.append(o)}if([...game.options].some(o=>o.value===prev))game.value=prev;syncSim();$('[data-info]').textContent='Protección económica global: '+(h.globalEconomyProtection===true?'activa':'pendiente')+'\nExclusión ranking de puntos: '+(h.pointsRankingExcluded===true?'activa':'pendiente');}catch{if(current(t,u))$('[data-resources]').textContent='Recursos del VPS no disponibles.'}}
async function apply(){if(!pending||!uid||busy)return;const req=pending,u=uid,t=generation;busy=true;submit.disabled=true;retry.hidden=true;status.textContent='Procesando…';try{await sessionFor(u);let result;if(req.action.startsWith('points_')){const a=req.action.slice(7);result=await request(a==='recover'?'/points/recover':'/points',u,a==='recover'?{requestId:req.id,originalRequestId:req.original,amount:req.value,reason:req.reason}:{requestId:req.id,action:a,amount:req.value,reason:req.reason});if(result?.requestId!==req.id)throw Error('unconfirmed');}else if(req.action==='adjust_wallet'||req.action==='recover_wallet'){const r=await client.functions.invoke('ga-owner-wallet-v1',{body:req.action==='recover_wallet'?{request:req.id,originalTransactionId:req.original,reason:req.reason}:{request:req.id,currency:req.currency,delta:req.value,reason:req.reason}});if(r.error||!r.data?.transaction_id)throw Error('unconfirmed');result=r.data;}else{const r=await client.rpc('ga_owner_control_v1',{p_request:req.id,p_action:req.action,p_value:req.value,p_reason:req.reason});if(r.error||!r.data)throw Error('unconfirmed');result=r.data;}if(!current(t,u))return;pending=null;submit.disabled=false;resetForm();status.textContent='Cambio confirmado. Actualiza tu perfil para ver los valores.';if(vps)refresh();}catch{if(current(t,u)){status.textContent='Resultado no confirmado. Reintenta con el mismo identificador.';retry.hidden=false;}}finally{if(current(t,u))busy=false;}}
form.addEventListener('submit',e=>{e.preventDefault();if(!uid||pending||busy||!form.reportValidity())return;const a=action.value,n=Number(value.value),reason=form.elements.reason.value.trim(),id=original.value.trim(),r=a==='recover_wallet',p=a==='points_recover',w=a==='adjust_wallet';if(!reason||(!r&&(!Number.isFinite(n)||Math.abs(n)>1000000||(!w&&!Number.isInteger(n))||(!w&&n<0)))||(w&&n===0)||((a==='points_add'||a==='points_remove'||p)&&n<=0)||(p&&!(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)))||(r&&!(/^[1-9][0-9]{0,18}$/.test(id))))return;if(!confirm('¿Aplicar este ajuste únicamente a tu cuenta?'))return;pending={id:crypto.randomUUID(),action:a,value:n,reason,original:id,currency:form.elements.currency.value};apply()});
retry.addEventListener('click',apply);
async function aux(path,body,out){if(!uid||auxBusy||!vps)return;const t=generation,u=uid;auxBusy=true;try{const r=await request(path,u,body);if(current(t,u))$(out).textContent=JSON.stringify(r,null,2);}catch{if(current(t,u))$(out).textContent='Operación no confirmada. No se reintentó automáticamente.';}finally{if(current(t,u))auxBusy=false;}}
$('[data-play]').addEventListener('click',()=>{if(!game.value)return;const body={game:game.value};if(Object.hasOwn(simActions,game.value))body.action=$('[data-sim-action]').value;if(game.value==='dados'){const amount=Number($('[data-sim-amount]').value);if(!Number.isInteger(amount)||amount<10||amount>100){$('[data-sim]').textContent='Apuesta simulada entre 10 y 100.';return;}body.amount=amount;}if(game.value==='onepiece:practice'){const answer=$('[data-practice-answer]').value;if(answer.trim()){if(new TextEncoder().encode(answer).length>256){$('[data-sim]').textContent='Respuesta demasiado larga.';return;}body.answer=answer;}}aux('/sandbox/play',body,'[data-sim]')});
$('[data-reset]').addEventListener('click',()=>{if(confirm('¿Reiniciar solo el estado simulado?'))aux('/sandbox/reset',{},'[data-sim]')});
$('[data-history]').addEventListener('click',()=>aux('/history/points',undefined,'[data-info]'));
$('[data-preview]').addEventListener('click',()=>aux('/content',undefined,'[data-info]'));
$('[data-refresh]').addEventListener('click',refresh);
client.auth.onAuthStateChange((event,s)=>{if(event==='SIGNED_OUT'||!s){clear();return}if(uid&&uid!==s.user?.id)clear();if(event==='TOKEN_REFRESHED'&&uid===s.user?.id)return;setTimeout(verify,0)});
sync();verify();
})();


/* Distribución especial: estado real y operación manual; el servidor mantiene el candado económico. */
(() => {
'use strict';
const client=window.GeoArmyAccount?.client;
if(!client||document.querySelector('[data-ga-prizes]'))return;
const host=document.querySelector('[data-ga-owner-root]');
if(!host)return;
const root=document.createElement('section');
root.hidden=true;root.setAttribute('data-ga-prizes','');
root.innerHTML='<hr><h3>Distribución especial de V-Bucks</h3><p data-prize-summary role="status"></p><label>Beneficiario<select data-prize-target></select></label><label>Tanda<select data-prize-round></select></label><button type="button" data-prize-release disabled>Acreditar tanda</button><button type="button" data-prize-refresh>Actualizar reparto</button><p data-prize-msg role="status" aria-live="polite"></p><div data-prize-list style="overflow-x:auto"></div>';
(host.querySelector('[data-ga-owner]')||host).append(root);
const $=s=>root.querySelector(s),target=$('[data-prize-target]'),round=$('[data-prize-round]'),release=$('[data-prize-release]'),refresh=$('[data-prize-refresh]'),msg=$('[data-prize-msg]');
let generation=0,uid=null,state=null,busy=false;
const fmt=n=>Number(n).toLocaleString('en-US');
function hide(){generation++;uid=null;state=null;busy=false;root.hidden=true;target.replaceChildren();round.replaceChildren();$('[data-prize-list]').replaceChildren();$('[data-prize-summary]').textContent='';msg.textContent='';release.disabled=true;}
function addOption(sel,value,label){const option=document.createElement('option');option.value=value;option.textContent=label;sel.append(option);}
function choices(){round.replaceChildren();if(!state)return;const winner=state.winners.find(w=>w.profile_id===target.value);
const next=winner?winner.next_round:state.rounds.find(r=>Number(r.remaining)>0)?.number;
if(next!=null){const r=state.rounds.find(x=>x.number===next);addOption(round,String(next),'Tanda '+next+' · '+fmt(winner?Number(winner.total)/10:r.remaining)+' V-Bucks');}
release.disabled=busy||state.status!=='owner'||!round.value;
}
function render(s){state=s;root.hidden=false;const credited=s.rounds.reduce((v,r)=>v+Number(r.credited),0);
$('[data-prize-summary]').textContent=fmt(credited)+' / '+fmt(s.total)+' V-Bucks acreditados · '+(s.status==='draft'?'Preparado, acreditaciones bloqueadas':s.status==='owner'?'Reparto manual habilitado':s.status==='paused'?'En pausa':'Completado');
const prev=target.value;target.replaceChildren();addOption(target,'','Todos los beneficiarios');for(const w of s.winners)addOption(target,w.profile_id,w.login);
if(s.winners.some(w=>w.profile_id===prev))target.value=prev;
const table=document.createElement('table');table.style.cssText='width:100%;border-collapse:collapse;text-align:left;font-size:13px';
const row=(values,header=false)=>{const tr=document.createElement('tr');for(const v of values){const td=document.createElement(header?'th':'td');td.style.cssText='padding:7px;border-bottom:1px solid #555';td.textContent=String(v);tr.append(td)}table.append(tr)};
row(['Beneficiario','Asignado','Acreditado','Pendiente'],true);for(const w of s.winners)row([w.login,fmt(w.total),fmt(w.credited),fmt(Number(w.total)-Number(w.credited))]);$('[data-prize-list]').replaceChildren(table);choices();}
async function call(body,expected){const {data}=await client.auth.getSession();const session=data?.session;if(!session||session.user.id!==expected)throw Error('session');const result=await client.functions.invoke('geoarmy-prize-distribution-owner',{body,headers:{Authorization:'Bearer '+session.access_token}});if(result.error||!result.data||result.data.error)throw Error('unconfirmed');return result.data;}
async function load(){const g=++generation;release.disabled=true;try{const {data}=await client.auth.getSession();const user=data?.session?.user;if(g!==generation)return;if(!user){hide();return}const check=await client.rpc('ga_is_my_owner_v1');if(g!==generation)return;if(check.error||check.data!==true){hide();return}uid=user.id;const s=await call({action:'state'},uid);if(g!==generation)return;if(!Array.isArray(s.rounds)||!Array.isArray(s.winners))throw Error('invalid state');render(s);}catch{if(g===generation){state=null;release.disabled=true;if(!root.hidden)msg.textContent='Estado no confirmado. Actualiza el reparto.';}}}
target.addEventListener('change',choices);refresh.addEventListener('click',()=>{if(!busy)load()});
release.addEventListener('click',async()=>{if(busy||!state||state.status!=='owner'||!round.value||!uid)return;const n=Number(round.value),profile=target.value||null,who=target.options[target.selectedIndex]?.textContent;if(!confirm('¿Acreditar la tanda '+n+' a '+who+'? Esta operación mueve V-Bucks reales en GEO ARMY.'))return;busy=true;release.disabled=true;refresh.disabled=true;target.disabled=true;round.disabled=true;const g=generation,u=uid;try{const r=await call({action:'release',round:n,profile,confirm:true},u);if(g===generation)msg.textContent='Confirmado: '+fmt(r.amount)+' V-Bucks nuevos acreditados.';}catch{if(g===generation)msg.textContent='Resultado no confirmado. Actualiza el reparto antes de repetir.';}finally{if(g===generation){busy=false;refresh.disabled=false;target.disabled=false;round.disabled=false;await load();}}});
client.auth.onAuthStateChange((event,s)=>{if(!s||event==='SIGNED_OUT'){hide();return}if(uid&&uid!==s.user.id)hide();if(event!=='TOKEN_REFRESHED')setTimeout(load,0)});
load();
})();

/* Límites de solicitudes de billetera — OWNER, sin editar premios ni saldos. */
(() => {
'use strict';
const client=window.GeoArmyAccount?.client, host=document.querySelector('[data-ga-owner-root]');
if(!client||!host||host.querySelector('[data-ga-redemption-limits]'))return;
const root=document.createElement('section');
root.hidden=true;root.setAttribute('data-ga-redemption-limits','');
root.innerHTML='<hr><h3>Límites de solicitudes de recompensas</h3><p>Los límites cuentan solicitudes pendientes y aprobadas por moneda. Cambiar un límite no cancela solicitudes existentes.</p><div data-limit-rows></div><button type="button" data-limit-refresh>Actualizar disponibilidad</button><p data-limit-msg role="status" aria-live="polite"></p>';
(host.querySelector('[data-ga-owner]')||host).append(root);
const rows=root.querySelector('[data-limit-rows]'), msg=root.querySelector('[data-limit-msg]'), refresh=root.querySelector('[data-limit-refresh]');
let generation=0, uid=null, busy=false, loaded=false;
function hide(){generation++;uid=null;busy=false;loaded=false;root.hidden=true;rows.replaceChildren();msg.textContent='';refresh.disabled=false;}
function current(g,u){return g===generation&&u===uid&&!!u;}
function valid(r){return r && ['VBUCKS','OWCOINS'].includes(r.currency_code)&&['member_open','global_open','member_limit','global_limit'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0)&&r.member_limit>=1&&r.global_limit>=r.member_limit;}
function render(data){
  if(!Array.isArray(data)||data.length!==2||!data.every(valid)||new Set(data.map(r=>r.currency_code)).size!==2)throw Error('invalid');
  const frag=document.createDocumentFragment();
  for(const r of data.slice().sort((a,b)=>a.currency_code==='VBUCKS'?-1:b.currency_code==='VBUCKS'?1:0)){
    const panel=document.createElement('div');panel.style.cssText='border:1px solid #66583c;border-radius:10px;padding:12px;margin:10px 0';
    const title=document.createElement('h4');title.textContent=(r.currency_code==='VBUCKS'?'Fortnite · V-Bucks':'Overwatch · OW Coins')+' — '+r.global_open+' / '+r.global_limit+' abiertas';panel.append(title);
    const form=document.createElement('form');form.style.cssText='display:grid;gap:6px;';
    const input=(label,value)=>{const l=document.createElement('label'),i=document.createElement('input');l.textContent=label;i.type='number';i.min='1';i.max='10000';i.step='1';i.required=true;i.value=String(value);l.append(i);form.append(l);return i;};
    const member=input('Máximo por miembro',r.member_limit),global=input('Máximo de toda la comunidad',r.global_limit);
    const save=document.createElement('button');save.type='submit';save.textContent='Guardar límites';form.append(save);
    form.addEventListener('submit',async e=>{
      e.preventDefault();if(busy||!loaded||!uid||!form.reportValidity())return;
      const m=Number(member.value),n=Number(global.value);
      if(!Number.isInteger(m)||!Number.isInteger(n)||m<1||n<m||n>10000){msg.textContent='El máximo global debe ser igual o mayor al individual.';return;}
      if(m===r.member_limit&&n===r.global_limit){msg.textContent='Sin cambios.';return;}
      if(!confirm('¿Cambiar el límite de '+(r.currency_code==='VBUCKS'?'Fortnite':'Overwatch')+' a '+m+' por miembro y '+n+' global? Afectará a nuevas solicitudes de la comunidad.'))return;
      const g=generation,u=uid;busy=true;loaded=false;refresh.disabled=true;rows.querySelectorAll('button,input').forEach(el=>el.disabled=true);msg.textContent='Guardando…';
      try{
        const session=await client.auth.getSession();if(!current(g,u)||session.data?.session?.user?.id!==u)throw Error('session');
        const result=await client.rpc('owner_set_redemption_limits_v1',{p_currency_code:r.currency_code,p_member_limit:m,p_global_limit:n,p_expected_member_limit:r.member_limit,p_expected_global_limit:r.global_limit});
        if(!current(g,u))return;if(result.error)throw result.error;render(result.data);loaded=true;msg.textContent='Límites actualizados.';
      }catch(e){if(current(g,u)){msg.textContent='Cambio no confirmado. Actualiza la disponibilidad antes de repetir.';}}
      finally{if(current(g,u)){busy=false;refresh.disabled=false;}}
    });
    panel.append(form);frag.append(panel);
  }
  rows.replaceChildren(frag);
}
async function load(){
  if(busy)return;const g=++generation;loaded=false;refresh.disabled=true;
  try{
    const s=await client.auth.getSession(),u=s.data?.session?.user?.id;
    if(g!==generation)return;if(s.error||!u){hide();return;}
    const check=await client.rpc('ga_is_my_owner_v1');
    if(g!==generation)return;if(check.error||check.data!==true){hide();return;}
    uid=u;root.hidden=false;
    const res=await client.rpc('get_my_redemption_capacity_v1');
    if(!current(g,u))return;if(res.error)throw res.error;
    render(res.data);loaded=true;msg.textContent='';
  }catch{if(g===generation){rows.replaceChildren();msg.textContent='Disponibilidad no confirmada. Actualiza el panel.';}}
  finally{if(g===generation)refresh.disabled=false;}
}
refresh.addEventListener('click',load);
client.auth.onAuthStateChange((event,s)=>{if(!s||event==='SIGNED_OUT'){hide();return;}if(uid&&uid!==s.user.id)hide();if(event!=='TOKEN_REFRESHED')setTimeout(load,0);});
load();
})();
