(()=>{'use strict';
const $=id=>document.getElementById(id), table='fortnite_challenge_catalog_v1', metrics={wins:'Victorias',kills:'Eliminaciones',matches:'Partidas'}, cols='id,title,metric,target,reward_vbucks,enabled,sort_order';
let client, epoch=0, busy=false, current=null, request=null, retryUntil=0, loading=false, seenToken=null, checking=false, member=null, receiptCursor=null, receiptLoaded=false, memberAbort=null;
const DAILY_URL="https://geoarmy.duckdns.org/api/fortnite/v1/challenges/daily";
function validateDaily(m,rows){
 const utc=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s;
 const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 const local=s=>Object.fromEntries(fmt.formatToParts(new Date(s)).map(p=>[p.type,p.value]));
 if(!m||m.schema!==1||m.mode!=='owner_preview'||m.state!=='disabled'||m.reason!=='PAYOUTS_OFF'||m.payoutsEnabled!==false||m.identity!=='unverified'||m.lastCheckedAt!==null||m.nextCheckAt!==null||!m.season||!(m.season.id===null||typeof m.season.id==='string')||!['pending','confirmed'].includes(m.season.status))throw Error('contract');
 const p=m.period;if(!p||p.timeZone!=='America/New_York'||!utc(p.startsAt)||!utc(p.endsAt))throw Error('period');
 const a=local(p.startsAt),b=local(p.endsAt),hours=(Date.parse(p.endsAt)-Date.parse(p.startsAt))/3600000;
 if(![23,24,25].includes(hours)||p.day!==a.year+'-'+a.month+'-'+a.day||[a,b].some(v=>v.hour!=='00'||v.minute!=='00'||v.second!=='00')||!p.startsAt.endsWith('.000Z')||!p.endsAt.endsWith('.000Z'))throw Error('period');
 if(!Array.isArray(m.challenges)||m.challenges.length!==rows.length||new Set(m.challenges.map(c=>c?.id)).size!==rows.length)throw Error('catalog');
 for(let i=0;i<rows.length;i++){const x=m.challenges[i],y=rows[i];if(!x||x.id!==y.id||x.title!==y.title||x.metric!==y.metric||!['wins','kills','matches'].includes(x.metric)||!Number.isInteger(x.target)||x.target<1||x.target!==y.target||!Number.isInteger(x.rewardVbucks)||x.rewardVbucks<1||x.rewardVbucks!==y.reward_vbucks||typeof x.enabled!=='boolean'||x.enabled!==y.enabled||x.status!=='disabled'||x.progress!==null||x.creditedAt!==null)throw Error('catalog');}
 return m;
}
function cancelRead(){if(request){request.abort();request=null;}}
function dailyState(m){
 $('daily-title').textContent='Participación y recompensas bloqueadas';
 $('daily-message').textContent=m?'La verificación permanente de Epic y la atribución de estadísticas siguen pendientes. No se realizan pagos.':'Estado del gateway no disponible. El catálogo se lee de Supabase; no hay progreso ni pagos verificables.';
 $('daily-period').textContent=m?m.period.day+' · Nueva York · hasta medianoche':'—';
 $('daily-season').textContent=m?(m.season.status==='confirmed'?'Ventana confirmada (no implica datos del perfil)':'Infinite S1 pendiente'):'—';
 $('daily-identity').textContent=m?'Verificación permanente pendiente':'—';
 $('daily-sync').textContent=m?'Sin productor conectado':'—';
}
async function readDaily(s,rows){
 if(Date.now()<retryUntil)return {model:null,message:'Límite de consultas del gateway; intenta más tarde.'};
 const ac=new AbortController();request=ac;const timer=setTimeout(()=>ac.abort(),12000);
 try{
 const res=await fetch(DAILY_URL,{method:'GET',headers:{Authorization:'Bearer '+s.access_token,Accept:'application/json'},credentials:'omit',cache:'no-store',redirect:'error',signal:ac.signal});
 if(res.status===401||res.status===403)return {denied:true};
 if(res.status===429){const raw=res.headers.get('Retry-After');const n=raw!==null&&/^\d+$/.test(raw)?Number(raw):60;retryUntil=Date.now()+Math.max(1,Number.isFinite(n)?n:60)*1000;return {model:null,message:'Límite de consultas del gateway; intenta más tarde.'};}
 if(!res.ok)return {model:null,message:'Gateway no disponible (HTTP '+res.status+').'};
 const data=validateDaily(await res.json(),rows);
 return {model:data,message:'Gateway conectado · catálogo verificado.'};
 }catch{return {model:null,message:'Gateway no disponible o respuesta incompatible.'};}
 finally{clearTimeout(timer);if(request===ac)request=null;}
}

const status=t=>{const n=$('status');n.textContent=t;n.hidden=!t;};
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
function clear(msg){cancelRead();resetMember();epoch++;current=null;dailyState(null);busy=false;loading=false;$('owner').hidden=true;$('cards').replaceChildren();$('editor').replaceChildren();$('new').replaceChildren();$('retry').hidden=false;status(msg);}
async function auth(){const {data,error}=await client.auth.getSession();const s=data?.session;if(error||!s?.access_token||!s.user?.id)return null;const r=await client.rpc('ga_is_my_owner_v1');const c=await client.auth.getSession();return !r.error&&r.data===true&&!c.error&&c.data?.session?.access_token===s.access_token?s:null;}
function field(label,name,type,value){const l=el('label',label);const n=el(type==='select'?'select':'input');n.name=name;n.required=true;if(type==='select'){for(const [k,v] of Object.entries(metrics)){const o=el('option',v);o.value=k;n.append(o);}}else{n.type=type;if(type==='number'){n.min='1';n.max='10000';n.step='1';}else n.maxLength=100;}n.value=value??'';l.append(n);return l;}
function formFields(form,row){const fields=el('div',undefined,'fields');if(!row){const id=field('Identificador','id','text','');id.querySelector('input').pattern='[a-z0-9-]{1,64}';id.querySelector('input').maxLength=64;fields.append(id);}fields.append(field('Nombre','title','text',row?.title),field('Objetivo','metric','select',row?.metric||'wins'),field('Cantidad','target','number',row?.target||1),field('V-Bucks','reward_vbucks','number',row?.reward_vbucks||5));const btn=el('button',row?'Guardar cambios':'Crear desafío');btn.type='submit';form.replaceChildren(fields,btn);form.onsubmit=e=>{e.preventDefault();save(form,row);};}
function render(rows,model,showEditor=true){
const cards=$('cards'),editor=$('editor');cards.replaceChildren();editor.replaceChildren();let total=0;
for(const row of rows){total+=row.reward_vbucks;const a=el('article',undefined,'mission-card');const metric=Object.hasOwn(metrics,row.metric)?row.metric:'other';a.dataset.metric=metric;
const head=el('div',undefined,'mission-head');head.append(el('small','DESAFÍO DIARIO','eyebrow'),el('span',metrics[row.metric]||'Objetivo','metric-pill'));
const art=el('div',undefined,'mission-art');art.setAttribute('aria-hidden','true');const img=el('img');img.src='/assets/mundo-03/infinite-challenge-'+(metric==='other'?'matches':metric)+'.webp';img.alt='';img.width=384;img.height=384;img.decoding='async';img.loading='lazy';art.append(img);
const goal=el('p','Objetivo: '+row.target+' '+(row.target===1?({wins:'victoria',kills:'eliminación',matches:'partida'}[row.metric]||'objetivo'):(metrics[row.metric]||'').toLowerCase()));
const progress=el('div',undefined,'mission-progress');const progressHead=el('div',undefined,'progress-head');const actual=row.member?.progress??null;progressHead.append(el('span','PROGRESO'),el('strong',(actual===null?'—':String(actual))+' / '+row.target));const line=el('div',undefined,'line');line.setAttribute('aria-hidden','true');if(actual!==null){const fill=el('i');fill.style.width=(100*actual/row.target)+'%';line.append(fill);}const tag=row.member?({disabled:'Desactivado',pending:'Datos pendientes',tracking:'En seguimiento',held:'En revisión',credited:'Acreditado en GEO ARMY'}[row.member.status]):model?'Desactivado · sin datos verificables':'Gateway no disponible · sin datos';progress.append(progressHead,line,el('small',tag,'tag'));
const reward=el('div',undefined,'reward mission-reward');const value=el('div',undefined,'reward-value');value.append(el('span','V','vcoin'),el('strong',String(row.reward_vbucks)),el('small','V-BUCKS'));reward.append(el('small','RECOMPENSA'),value);
a.append(head,el('h2',row.title),art,goal,progress,reward);cards.append(a);
if(showEditor){const f=el('form');formFields(f,row);f.prepend(el('h3',row.title));editor.append(f);}
} $('total').textContent=total+' V-Bucks';$('owner-admin').hidden=!showEditor;if(showEditor)formFields($('new'),null);else $('new').replaceChildren();}
function resetMember(){
 if(memberAbort){memberAbort.abort();memberAbort=null;}member=null;receiptCursor=null;receiptLoaded=false;
 $('participation').hidden=true;$('receipts').hidden=true;$('receipts').open=false;$('receipt-list').replaceChildren();$('more-receipts').hidden=true;$('challenge-consent').checked=false;$('enroll').disabled=true;$('withdraw').disabled=false;
}
async function sessionOnly(){const {data,error}=await client.auth.getSession();const s=data?.session;return !error&&s?.access_token&&s.user?.id?s:null;}
function renderMember(m,owner,ownerRows){
 member={model:m,owner};$('daily-title').textContent=m.rewardsEnabled?'Desafíos diarios':'Recompensas bloqueadas';
 $('daily-message').textContent=m.rewardsEnabled?'El servidor verifica el progreso. Los créditos confirmados se registran en GEO ARMY.':'El progreso depende de la disponibilidad del servidor. No se generan nuevos créditos.';
 $('daily-period').textContent=m.period.day+' · Nueva York · hasta medianoche';$('daily-season').textContent=m.seasonId||'Pendiente';$('daily-identity').textContent=m.eligibility==='link_required'?'Vínculo requerido':'Vínculo confirmado';$('daily-sync').textContent=m.lastCheckedAt?new Date(m.lastCheckedAt).toLocaleString('es',{timeZone:'America/New_York'}):'Pendiente';
 const rows=m.challenges.map(x=>({id:x.id,title:x.title,metric:x.metric,target:x.target,reward_vbucks:x.rewardVbucks,enabled:x.enabled,member:x}));
 if(owner&&(!ownerRows||ownerRows.length!==rows.length||!ownerRows.every((x,i)=>['id','title','metric','target','reward_vbucks','enabled'].every(k=>x[k]===rows[i][k]))))throw Error('catalog');
 render(rows,m,owner);$('participation').hidden=false;$('receipts').hidden=false;
 $('participation-message').textContent=({link_required:'Vincula tu cuenta Epic para participar.',not_enrolled:'Inscripción voluntaria. El primer día elegible comienza a la siguiente medianoche de Nueva York.',next_day:'Inscripción confirmada. Comienzas la siguiente medianoche de Nueva York.',enrolled:'Inscripción activa.'})[m.eligibility];
 $('epic-link').hidden=m.eligibility!=='link_required';$('consent-label').hidden=m.eligibility!=='not_enrolled';$('enroll').hidden=m.eligibility!=='not_enrolled';$('withdraw').hidden=!['next_day','enrolled'].includes(m.eligibility);$('challenge-consent').checked=false;$('enroll').disabled=true;
}
async function memberAction(method){
 if(!member||!current||busy||loading||memberAbort||(method==='POST'&&(member.model.eligibility!=='not_enrolled'||!$('challenge-consent').checked)))return;
 if(method==='DELETE'&&(!['next_day','enrolled'].includes(member.model.eligibility)||!window.confirm('¿Retirar tu participación? Se elimina la evidencia de progreso; los créditos anteriores permanecen.')))return;
 const g=epoch,token=current,ac=new AbortController();memberAbort=ac;busy=true;$('enroll').disabled=true;$('withdraw').disabled=true;
 try{const s=await sessionOnly();if(g!==epoch||!s||s.access_token!==token)return;const r=await window.GAChallengeMember.enrollment(token,method,ac.signal);if(g!==epoch)return;const now=await sessionOnly();if(g!==epoch||!now||now.access_token!==token)return;if(r.status===200){busy=false;await load();}else if(r.status===401||r.status===403)clear('Acceso no autorizado.');else status(r.status===409?'Inscripción no disponible.':r.status===429?'Límite de consultas. Intenta más tarde.':'No se pudo completar la operación.');}
 catch{if(g===epoch)status('No se pudo completar la operación.');}
 finally{if(memberAbort===ac)memberAbort=null;if(g===epoch){busy=false;$('withdraw').disabled=false;$('enroll').disabled=!$('challenge-consent').checked;}}
}
async function readReceipts(){
 if(!member||!current||busy||loading||memberAbort||(receiptLoaded&&receiptCursor===null))return;
 const g=epoch,token=current,ac=new AbortController();memberAbort=ac;$('more-receipts').disabled=true;
 try{const s=await sessionOnly();if(g!==epoch||!s||s.access_token!==token)return;const r=await window.GAChallengeMember.rewards(token,receiptCursor,ac.signal);if(g!==epoch)return;const now=await sessionOnly();if(g!==epoch||!now||now.access_token!==token)return;if(r.status===401||r.status===403){clear('Acceso no autorizado.');return;}if(r.status!==200){status('No se pudo leer el historial.');return;}if(!receiptLoaded&&!r.data.rewards.length)$('receipt-list').append(el('p','Todavía no hay créditos registrados.'));for(const x of r.data.rewards){const line=el('div',undefined,'receipt-row');line.append(el('span',x.period+' · '+x.challengeId),el('strong',x.grossVbucks+' V-Bucks'));$('receipt-list').append(line);}receiptLoaded=true;receiptCursor=r.data.nextCursor;$('more-receipts').hidden=receiptCursor===null;}
 catch{if(g===epoch)status('No se pudo leer el historial.');}finally{if(memberAbort===ac)memberAbort=null;if(g===epoch)$('more-receipts').disabled=false;}
}
async function load(){
 cancelRead();resetMember();const g=++epoch;current=null;loading=true;dailyState(null);$('owner').hidden=true;$('retry').hidden=true;status('');
 try{
 const s=await sessionOnly();if(g!==epoch)return;if(!s){clear('Desafíos · Próximamente.');return;}seenToken=s.access_token;
 const a=await auth();if(g!==epoch)return;const isOwner=!!a&&a.access_token===s.access_token;
 const ac=new AbortController();memberAbort=ac;const remoteNew=window.GAChallengeMember?await window.GAChallengeMember.progress(s.access_token,isOwner,ac.signal):{status:404};if(memberAbort===ac)memberAbort=null;if(g!==epoch)return;
 const check=await sessionOnly();if(g!==epoch)return;if(!check||check.access_token!==s.access_token){clear('La sesión cambió.');return;}
 if(remoteNew.status===200){
 let ownerRows=null;if(isOwner){const q=await client.from(table).select(cols).order('sort_order').order('id');if(g!==epoch)return;if(q.error)throw Error('catalog');ownerRows=q.data||[];const again=await auth();if(g!==epoch)return;if(!again||again.access_token!==s.access_token){clear('Acceso no autorizado.');return;}}
 current=s.access_token;renderMember(remoteNew.data,isOwner,ownerRows);$('owner').hidden=false;$('retry').textContent='Actualizar';$('retry').hidden=false;status('');return;
 }
 if(!isOwner||remoteNew.status===401||remoteNew.status===403){clear('Desafíos · Próximamente.');return;}
 if(![404,503,429].includes(remoteNew.status)){clear('Servicio no disponible.');return;}
 const r=await client.from(table).select(cols).order('sort_order').order('id');if(g!==epoch)return;
 const again=await auth();if(g!==epoch)return;if(!again||again.access_token!==s.access_token){clear('La sesión cambió.');return;}if(r.error)throw Error('catalog');
 const rows=r.data||[];const remote=await readDaily(s,rows);if(g!==epoch)return;
 const final=await auth();if(g!==epoch)return;if(!final||final.access_token!==s.access_token){clear('La sesión cambió.');return;}if(remote.denied){clear('Acceso al gateway no autorizado.');return;}
 current=s.access_token;dailyState(remote.model);render(rows,remote.model);$('owner').hidden=false;$('retry').textContent='Actualizar';$('retry').hidden=false;status(remote.message);
 }catch{if(g===epoch)clear('No se pudo cargar el catálogo.');}finally{if(g===epoch){loading=false;busy=false;}}
}
async function save(form,row){if(busy||!current)return;busy=true;const g=epoch,token=current,btn=form.querySelector('button');btn.disabled=true;status('Guardando…');try{const s=await auth();if(g!==epoch)return;if(!s||s.access_token!==token){clear('Acceso no autorizado.');return;}const fd=new FormData(form),title=String(fd.get('title')||'').trim(),metric=String(fd.get('metric')),target=Number(fd.get('target')),reward=Number(fd.get('reward_vbucks'));if(!title||title.length>100||!Object.hasOwn(metrics,metric)||!Number.isInteger(target)||target<1||target>10000||!Number.isInteger(reward)||reward<1||reward>10000)throw Error('invalid');const data={title,metric,target,reward_vbucks:reward};let result;if(row){result=await client.from(table).update(data).eq('id',row.id).select('id').single();}else{const id=String(fd.get('id')||'');if(!/^[a-z0-9-]{1,64}$/.test(id))throw Error('invalid');result=await client.from(table).insert({...data,id,enabled:false,sort_order:100}).select('id').single();}if(g!==epoch)return;if(result.error||!result.data)throw Error('save');await load();}catch{if(g===epoch)status('No se pudo guardar. Comprueba los campos o el identificador.');}finally{busy=false;btn.disabled=false;}}
function onSession(event,s){
 const token=s?.access_token||null;
 if(event==='INITIAL_SESSION'){seenToken=token;return;}
 if(event==='SIGNED_IN'&&token&&token===seenToken)return;
 if(event==='TOKEN_REFRESHED'&&token&&token===seenToken)return;
 seenToken=token;clear('');
 if(token){const g=epoch;setTimeout(()=>{if(g===epoch)load();},0);}else status('Desafíos · Próximamente.');
}
async function recheckVisible(){
 if(checking||loading||busy||!current)return;
 checking=true;const g=epoch,token=current;
 try{const s=member&&!member.owner?await sessionOnly():await auth();if(g!==epoch)return;if(!s||s.access_token!==token){clear('Desafíos · Próximamente.');if(s)load();return;}if(member&&!member.owner&&!memberAbort){const ac=new AbortController();memberAbort=ac;try{const r=await window.GAChallengeMember.progress(token,false,ac.signal);if(g===epoch&&r.status!==200)clear('Desafíos · Próximamente.');}finally{if(memberAbort===ac)memberAbort=null;}}}
 catch{if(g===epoch)clear('No se pudo verificar el acceso.');}
 finally{checking=false;}
}
try{client=window.supabase.createClient(window.GEOARMY_SUPABASE_URL,window.GEOARMY_SUPABASE_ANON_KEY);$('retry').addEventListener('click',()=>{if(!busy&&!loading)load();});$('challenge-consent').addEventListener('change',()=>{$('enroll').disabled=!$('challenge-consent').checked;});$('enroll').addEventListener('click',()=>memberAction('POST'));$('withdraw').addEventListener('click',()=>memberAction('DELETE'));$('receipts').addEventListener('toggle',()=>{if($('receipts').open&&!receiptLoaded)readReceipts();});$('more-receipts').addEventListener('click',readReceipts);client.auth.onAuthStateChange(onSession);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')recheckVisible();});load();}catch{clear('Acceso no disponible.');}
})();