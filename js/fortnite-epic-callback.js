/* Dedicated Epic return: never load the usual account module (daily claims, profile sync or other effects). */
(function(){
'use strict';
const title=document.getElementById('epicTitle'),msg=document.getElementById('epicMessage'),back=document.getElementById('epicBack');
function show(t,m){title.textContent=t;msg.textContent=m;back.hidden=false;}
function validVerification(d){
 return !!d&&typeof d==='object'&&d.schema===1&&d.rankingEligible===false&&(
 (d.state==='link_required'&&d.epicName===null&&d.verifiedAt===null)||
 (['unverified','verified'].includes(d.state)&&typeof d.epicName==='string'&&d.epicName.trim().length>0&&d.epicName.length<=128&&
 (d.state==='unverified'?d.verifiedAt===null:typeof d.verifiedAt==='string'&&Number.isFinite(Date.parse(d.verifiedAt))&&new Date(d.verifiedAt).toISOString()===d.verifiedAt)));
}
function epicError(code,status,retry){
 const map={EPIC_OAUTH_CALLBACK_INVALID:'La respuesta de Epic no es válida. Inicia de nuevo.',EPIC_OAUTH_STATE_INVALID:'La verificación venció, ya se utilizó o la sesión cambió. Inicia de nuevo.',GEOARMY_AUTH_REQUIRED:'Tu sesión GEO ARMY cambió o venció. Inicia sesión y comienza de nuevo.',TWITCH_REQUIRED:'Necesitas una sesión de Twitch en GEO ARMY.',GEOARMY_PROFILE_REQUIRED:'Necesitas un perfil de miembro GEO ARMY.',ORIGIN_FORBIDDEN:'Origen no autorizado.',EPIC_RESOLVED_LINK_REQUIRED:'Primero vincula una cuenta Epic que el Tracker pueda resolver.',EPIC_IDENTITY_MISMATCH:'La cuenta autorizada en Epic no coincide con tu cuenta vinculada.',EPIC_LINK_CHANGED:'La cuenta vinculada cambió durante la verificación. Inicia de nuevo.',EPIC_OAUTH_IN_PROGRESS:'Ya hay una verificación en curso. Vuelve a comprobar el estado.',EPIC_OAUTH_PENDING:'La verificación de Epic todavía no está disponible.',EPIC_IDENTITY_UNAVAILABLE:'Epic no pudo confirmar la identidad ahora. Inténtalo más tarde.',REQUEST_TOO_LARGE:'La respuesta de Epic supera el tamaño permitido.',JSON_REQUIRED:'La respuesta de Epic no tiene un formato válido.'};
 if(status===429){const n=Number(retry);return Number.isFinite(n)&&n>0?'Límite de consultas. Espera al menos '+Math.ceil(n)+' segundos.':'Límite de consultas. Inténtalo más tarde.';}
 return Object.hasOwn(map,code)?map[code]:status===401?'La sesión GEO ARMY no está disponible.':status===403?'Acceso no autorizado.':'La verificación de Epic no está disponible ahora.';
}
function capture(){
  const p=new URLSearchParams(location.search),code=p.getAll('code'),state=p.getAll('state'),error=p.has('error')||p.has('error_description');
  history.replaceState(null,'',location.pathname);
  if(error)return {cancelled:true};
  if(code.length!==1||state.length!==1||!code[0]||!state[0]||new TextEncoder().encode(JSON.stringify({code:code[0],state:state[0]})).length>4096)return null;
  return {code:code[0],state:state[0]};
}
function load(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.referrerPolicy='no-referrer';s.onload=resolve;s.onerror=reject;document.head.appendChild(s);});}
let args;
try{args=capture();}catch{show('No se pudo procesar el retorno','No fue posible limpiar la dirección. Vuelve a Mi carrera e inicia de nuevo.');return;}
if(location.origin!=='https://geoarmy.tv'||location.pathname!=='/auth/fortnite-epic/callback/'){args=null;show('Dirección no válida','Inicia la verificación desde Mi carrera.');return;}
if(args?.cancelled){args=null;show('Verificación cancelada','No se verificó la propiedad de la cuenta.');return;}
if(!args){show('Inicia desde Mi carrera','No hay una respuesta de Epic válida en esta página.');return;}
(async()=>{
 let ctl,timeout,subscription;
 try{
  await load('/js/geoarmy-config.js');
  await load('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js');
  // Same Supabase session as the site, without starting Twitch OAuth or interpreting Epic codes.
  const GeoArmyAccount={client:window.supabase.createClient(window.GEOARMY_SUPABASE_URL,window.GEOARMY_SUPABASE_ANON_KEY,{auth:{detectSessionInUrl:false,autoRefreshToken:false}})};
  const c=GeoArmyAccount.client,first=await c.auth.getSession(),session=first.data?.session;
  if(first.error||!session?.access_token||!session.user?.id)throw Error('session_changed');
  let changed=false;
  ctl=new AbortController();timeout=setTimeout(()=>ctl.abort(),25000);
  subscription=c.auth.onAuthStateChange((event,s)=>{if(event!=='INITIAL_SESSION'&&(!s||s.user?.id!==session.user.id||s.access_token!==session.access_token)){changed=true;ctl.abort();}}).data.subscription;
  const owner=await c.rpc('ga_is_my_owner_v1');
  if(owner.error||owner.data!==true){show('Verificación en revisión','La prueba inicial está habilitada únicamente para el propietario.');return;}
  const current=await c.auth.getSession();
  if(changed||current.error||current.data?.session?.access_token!==session.access_token||current.data?.session?.user?.id!==session.user.id)throw Error('session_changed');
  const payload=JSON.stringify(args);args=null;
  const base='https://geoarmy.duckdns.org/api/fortnite/v1';
  const options={headers:{Accept:'application/json',Authorization:'Bearer '+session.access_token},credentials:'omit',cache:'no-store',redirect:'error',signal:ctl.signal};
  const readJson=async response=>{try{return await response.json();}catch{return null;}};
  async function sameSession(){
    const after=await c.auth.getSession();
    if(changed||after.error||after.data?.session?.access_token!==session.access_token||after.data?.session?.user?.id!==session.user.id)throw Error('session_changed');
  }
  const r=await fetch(base+'/verify/complete',{...options,method:'POST',headers:{...options.headers,'Content-Type':'application/json'},body:payload});
  let d=await readJson(r);
  await sameSession();
  if(!r.ok){show('No se completó la verificación',epicError(d?.code,r.status,r.headers.get('Retry-After')));return;}
  if(!validVerification(d)||d.state!=='verified'){
    const status=await fetch(base+'/verify',options);
    d=await readJson(status);
    await sameSession();
    if(!status.ok){show('No se pudo confirmar la verificación',epicError(d?.code,status.status,status.headers.get('Retry-After')));return;}
  }
  if(!validVerification(d)||d.state!=='verified'){show('Verificación no confirmada','El servidor no devolvió una prueba de propiedad válida.');return;}
  show('Propiedad de cuenta Epic comprobada','La prueba pertenece a esta sesión y dura como máximo 24 horas. El ranking competitivo sigue desactivado.');
 }catch(e){show('No se completó la verificación',e?.message==='session_changed'?'La sesión GEO ARMY cambió o venció. Inicia una nueva verificación desde Mi carrera.':'No se pudo completar el retorno. Vuelve a Mi carrera y comprueba el estado antes de intentarlo de nuevo.');}
 finally{args=null;if(timeout)clearTimeout(timeout);subscription?.unsubscribe();}
})();
})();
