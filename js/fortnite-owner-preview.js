/* GEO ARMY — acceso anticipado OWNER; Tracker autenticado, sin simuladores ni premios. */
(function(){
  'use strict';
  const RELEASE="6fc6f2d22364e0f726056c993c6a388d38b98f90";
  const FN='geoarmy-fortnite-owner-preview';
  const portal=document.getElementById('gafOwnerPortal');
  const root=document.getElementById('gafOwnerPreview');
  if(!portal&&!root)return;
  const view=root?root.dataset.view:'access';
  const allowedViews=['index','mi-carrera','ranking','historial','espiritus'];
  if(root&&!allowedViews.includes(view))return;
  const message=root&&document.getElementById('gafOwnerMessage');
  const retry=root&&document.getElementById('gafOwnerRetry');
  let frame=null, generation=0, client;
  // El iframe mantiene origen opaco. Solo el padre usa la sesión existente.
  const TRACKER='https://geoarmy.duckdns.org/api/fortnite/v1';
  const LIVE_VIEWS=new Set(['mi-carrera','ranking','historial']);
  const ACTIONS=Object.freeze({profile:['GET','/profile','mi-carrera'],link:['POST','/link','mi-carrera'],unlink:['DELETE','/link','mi-carrera'],refresh:['POST','/refresh','mi-carrera'],leaderboard:['GET','/leaderboard','ranking'],history:['GET','/history','historial']});
  let frameChannel=null,frameUser=null,requests=new Set();
  function validResponse(action,d){
  const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
  const has=(x,k)=>Object.hasOwn(x,k);
  const date=x=>x===null||(typeof x==='string'&&Number.isFinite(Date.parse(x)));
  const stats=x=>object(x)&&['wins','kills','matches','deaths','kd','winRate','minutesPlayed'].every(k=>has(x,k)&&(x[k]===null||(typeof x[k]==='number'&&Number.isFinite(x[k])&&x[k]>=0&&(['kd','winRate'].includes(k)||Number.isInteger(x[k]))&&(k!=='winRate'||x[k]<=100))));
  const scope=x=>x===null||(object(x)&&typeof x.label==='string'&&stats(x.overall)&&object(x.modes)&&Object.keys(x.modes).every(k=>['solo','duo','trio','squad','ltm'].includes(k)&&stats(x.modes[k]))&&typeof x.observedAt==='string'&&date(x.observedAt)&&has(x,'sourceModifiedAt')&&date(x.sourceModifiedAt));
  const common=x=>object(x)&&x.schema===1&&x.source==='gateway'&&x.synthetic===false&&object(x.sync)&&['idle','syncing','ok','stale','error'].includes(x.sync.status)&&date(x.sync.lastUpdated)&&date(x.sync.lastAttempt)&&(!has(x.sync,'error')||(object(x.sync.error)&&['RATE_LIMITED','PROVIDER_ERROR','LOCAL_BUSY'].includes(x.sync.error.code)))&&object(x.availability)&&['unlinked','pending','resolved'].includes(x.availability.identity)&&['pending','available'].includes(x.availability.season)&&['pending','available'].includes(x.availability.lifetime)&&[null,'transition_unconfirmed','provider_pending'].includes(x.availability.seasonReason)&&['unconfigured','ready','pending','RATE_LIMITED','PROVIDER_ERROR','LOCAL_BUSY'].includes(x.availability.provider)&&['request_only','volatile_authorized'].includes(x.availability.retention)&&x.availability.epicOAuth==='pending_brand_approval';
  const link=x=>object(x.link)&&x.privacy===null&&((x.link.state==='none'&&x.link.epicName===null&&x.availability.identity==='unlinked')||(x.link.state==='unverified'&&typeof x.link.epicName==='string'&&x.link.epicName.trim().length>0&&['pending','resolved'].includes(x.availability.identity)));
  const history=x=>common(x)&&link(x)&&Array.isArray(x.seasons)&&x.seasons.length<=1&&x.seasons.every(s=>object(s)&&s.id==='infinite-s1'&&typeof s.label==='string'&&s.status==='current'&&s.completeness==='provisional'&&s.basis==='season'&&date(s.startedAt)&&date(s.recordedTo)&&s.recordedFrom===null&&Array.isArray(s.series)&&s.series.length===0&&['pending','available'].includes(s.availability)&&scope(s.scope)&&(s.scope===null||(x.availability.season==='available'&&s.availability==='available'&&x.link.state==='unverified')));
  if(!common(d))return false;
  if(action==='leaderboard')return Array.isArray(d.players)&&d.players.length===0&&d.selfId===null&&Array.isArray(d.seasons)&&d.seasons.length===2&&d.seasons[0]?.id==='season'&&d.seasons[1]?.id==='lifetime'&&d.seasons.every(s=>typeof s.label==='string')&&d.rules?.kdMinMatches===25;
  if(action==='history')return history(d);
  if(!['profile','link','refresh','unlink'].includes(action)||!link(d)||!object(d.scopes)||!has(d.scopes,'season')||!has(d.scopes,'lifetime')||!scope(d.scopes.season)||!scope(d.scopes.lifetime))return false;
  if(d.availability.season==='pending'&&(d.scopes.season!==null||d.battlePass!==null))return false;
  if(d.battlePass!==null&&(!object(d.battlePass)||!Number.isInteger(d.battlePass.level)||d.battlePass.level<0||d.battlePass.progress!==null))return false;
  if(d.link.state==='none'&&(d.scopes.season!==null||d.scopes.lifetime!==null||d.battlePass!==null))return false;
  if(action==='unlink'&&d.link.state!=='none')return false;
  if(action==='link'||action==='refresh')return object(d.refresh)&&typeof d.refresh.polled==='boolean'&&history(d.history)&&d.history.link.state===d.link.state&&d.history.link.epicName===d.link.epicName;
  return true;
}
  function safeMessage(status,retryAfter){
  const n=Number(retryAfter);
  return status===401?'La sesión de GEO ARMY no es válida. Inicia sesión de nuevo.':status===403?'Acceso no autorizado. Comprueba tu cuenta de Twitch y perfil GEO ARMY.':status===429?(Number.isFinite(n)&&n>0?'Límite de consultas. Espera al menos '+Math.ceil(n)+' segundos antes de actualizar.':'Límite de consultas. Inténtalo más tarde.'):status===404?'Cuenta o servicio no disponible.':status===400?'Comprueba el nombre Epic.':status===409?'El vínculo cambió o hay una actualización en curso. Vuelve a comprobarlo.':status===503?'El proveedor o el Tracker no está disponible todavía.':'El Tracker no está disponible. Inténtalo de nuevo.';
}
  function shouldRead(action,d){
  if(d.link?.state!=='unverified'||d.availability.provider==='unconfigured')return false;
  if(action==='profile')return !d.scopes.season&&!d.scopes.lifetime;
  if(action==='history')return d.availability.season==='available'&&!d.seasons.some(s=>s.scope!==null);
  if(action==='link')return d.availability.identity==='resolved'&&!d.refresh.polled&&!d.scopes.season&&!d.scopes.lifetime;
  return false;
}
  function displaySync(d){
  const code=d.sync?.error?.code;
  if(!code)return d;
  return {...d,sync:{...d.sync,error:{code,message:code==='RATE_LIMITED'?'Límite de consultas. Respeta el intervalo de actualización.':code==='LOCAL_BUSY'?'El Tracker está ocupado. Inténtalo más tarde.':'El proveedor no devolvió estadísticas. Inténtalo más tarde.'}}};
}
  function liveHtml(html,channel){
    if(!LIVE_VIEWS.has(view))return html;
    const old="script-src 'none'; form-action 'none'; base-uri 'none'";
    if(html.split(old).length!==2||/<script\b/i.test(html)||!html.includes('</body>'))throw Error('unexpected_preview');
    return html.replace(old,"script-src 'nonce-"+channel+"'; form-action 'none'; base-uri 'none'")
      .replace('</body>','<script nonce="'+channel+'" data-channel="'+channel+'" src="https://geoarmy.tv/js/fortnite-owner-ui-v1/'+view+'.js"><\/script>\n</body>');
  }
  async function trackerMessage(event){
    const d=event.data,port=event.ports&&event.ports[0];
    if(!port||!d||d.type!=='gaf-owner-tracker'||!frame||event.source!==frame.contentWindow||event.origin!=='null'||d.channel!==frameChannel||!LIVE_VIEWS.has(view))return;
    const route=Object.hasOwn(ACTIONS,d.action)?ACTIONS[d.action]:null;
    const finish=(payload)=>{try{port.postMessage(payload);}catch{}finally{port.close();}};
    if(!route||route[2]!==view){finish({ok:false,message:'Acción no permitida.'});return;}
    let body;
    if(d.action==='link'){
      const n=typeof d.body?.epicName==='string'?d.body.epicName.trim():'';
      if(n.length<3||n.length>32||/[<>"'\x60\\\x00-\x1f]/.test(n)){finish({ok:false,message:'Nombre Epic inválido.'});return;}
      body={epicName:n};
    }else if(d.body!==undefined&&d.body!==null){finish({ok:false,message:'Solicitud inválida.'});return;}
    if(requests.size>0){finish({ok:false,message:'Ya hay una operación en curso.'});return;}
    const g=generation,uid=frameUser,controller=new AbortController();requests.add(controller);
    const timer=setTimeout(()=>controller.abort(),22000);
    const active=()=>g===generation&&!!frame&&frameUser===uid;
    try{
      const first=await client.auth.getSession(),s=first.data?.session;
      if(!active()||first.error||!s?.access_token||s.user?.id!==uid)throw Error('session_changed');
      // Request-only: never persist readings; only this frame receives the active response.
      const send=async(method,path,payload)=>{
        const res=await fetch(TRACKER+path,{method,headers:{Accept:'application/json',Authorization:'Bearer '+s.access_token,...(payload?{'Content-Type':'application/json'}:{})},...(payload?{body:JSON.stringify(payload)}:{}),credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal});
        if(!active())throw Error('session_changed');
        if(!res.ok)throw Object.assign(Error(safeMessage(res.status,res.headers.get('Retry-After'))),{status:res.status,known:true});
        return res.json();
      };
      let raw=await send(route[0],route[1],body);
      if(!validResponse(d.action,raw))throw Object.assign(Error('El Tracker devolvió un contrato de datos no compatible.'),{known:true});
      if(shouldRead(d.action,raw)){
        try{
          const fresh=await send('POST','/refresh');
          if(!validResponse('refresh',fresh)||fresh.link.epicName!==raw.link.epicName)throw Object.assign(Error('El Tracker devolvió una lectura no compatible.'),{known:true});
          raw=d.action==='history'?fresh.history:fresh;
        }catch(e){
          if(e.status===401||e.status===403||e.message==='session_changed'||!active()||controller.signal.aborted||e.status===409||!e.known)throw e;
          raw={...raw,sync:{...raw.sync,status:'error',error:{code:e.status===429?'RATE_LIMITED':'PROVIDER_ERROR',message:e.message}}};
        }
      }
      const current=await client.auth.getSession();
      if(!active()||current.error||current.data?.session?.user?.id!==uid||current.data?.session?.access_token!==s.access_token)throw Error('session_changed');
      finish({ok:true,data:raw.sync?.error?.message?raw:displaySync(raw)});
    }catch(e){
      finish({ok:false,message:e?.message==='session_changed'?'La sesión cambió. Vuelve a entrar.':e?.known?e.message:'No se pudo conectar al Tracker. Reintenta.'});
      if(e?.status===401||e?.status===403){++generation;clear();note(safeMessage(e.status),true);}
    }
    finally{clearTimeout(timer);requests.delete(controller);}
  }
  if(root&&LIVE_VIEWS.has(view))window.addEventListener('message',trackerMessage);
  function clear(){
    requests.forEach(c=>c.abort());requests.clear();frameChannel=null;frameUser=null;
    if(portal){
      portal.removeAttribute('href');
      portal.setAttribute('aria-disabled','true');
      portal.classList.add('m3f-entry--locked');
      const s=portal.querySelector('.m3f-status');if(s)s.textContent='PRÓXIMAMENTE';
    }
    if(frame){frame.remove();frame=null;}
    if(root)root.hidden=false;
  }
  function note(text,again){
    if(message)message.textContent=text;
    if(retry)retry.hidden=!again;
  }
  async function refresh(){
    const g=++generation;
    clear();note('Comprobando acceso anticipado…',false);
    try{
      const first=await client.auth.getSession();
      if(g!==generation)return;
      const session=first.data&&first.data.session;
      if(first.error||!session||!session.user||!session.access_token){
        note('Mundo 03 · Próximamente. Inicia sesión desde la portada si eres OWNER.',true);return;
      }
      const result=await client.functions.invoke(FN,{body:{view},headers:{Authorization:'Bearer '+session.access_token}});
      if(g!==generation)return;
      const current=await client.auth.getSession();
      if(g!==generation)return;
      if(current.error||!current.data.session||current.data.session.user.id!==session.user.id||current.data.session.access_token!==session.access_token){
        clear();note('La sesión cambió. Vuelve a comprobar el acceso.',true);return;
      }
      if(result.error||!result.data||result.data.release!==RELEASE){
        clear();note('Mundo 03 · Próximamente. Acceso reservado al propietario.',true);return;
      }
      if(portal&&result.data.allowed===true){
        portal.href='/mundo-03/index.html';
        portal.removeAttribute('aria-disabled');
        portal.classList.remove('m3f-entry--locked');
        const s=portal.querySelector('.m3f-status');if(s)s.textContent='ACCESO OWNER';
      }else if(root&&typeof result.data.html==='string'&&result.data.html.startsWith('<!DOCTYPE html>')){
        frame=document.createElement('iframe');
        frame.title='GEO ARMY · Mundo 03 Fortnite';
        const live=LIVE_VIEWS.has(view);
        frame.setAttribute('sandbox',live?'allow-scripts allow-forms allow-top-navigation-by-user-activation':'allow-top-navigation-by-user-activation');
        frame.setAttribute('referrerpolicy','no-referrer');
        frame.className='gaf-owner-frame';
        frameChannel=live?Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join(''):null;
        frameUser=session.user.id;
        frame.srcdoc=live?liveHtml(result.data.html,frameChannel):result.data.html;
        document.body.appendChild(frame);
        root.hidden=true;
      }else note('Mundo 03 · Próximamente.',true);
    }catch(e){if(g===generation){clear();note('Acceso no disponible. Inténtalo de nuevo.',true);}}
  }
  function start(){
    try{
      client=portal?window.GeoArmyAccount&&window.GeoArmyAccount.client:
        window.supabase&&window.GEOARMY_SUPABASE_URL&&window.GEOARMY_SUPABASE_ANON_KEY?
        window.supabase.createClient(window.GEOARMY_SUPABASE_URL,window.GEOARMY_SUPABASE_ANON_KEY):null;
      if(!client){clear();note('No se pudo comprobar el acceso.',true);return;}
      if(retry)retry.addEventListener('click',refresh);
      client.auth.onAuthStateChange((event,s)=>{
        if(event==='INITIAL_SESSION')return;
        ++generation;clear();
        if(!s||event==='SIGNED_OUT'){note('Mundo 03 · Próximamente. Inicia sesión desde la portada si eres OWNER.',true);return;}
        setTimeout(refresh,0);
      });
      document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh();});
      refresh();
    }catch(e){clear();note('No se pudo comprobar el acceso.',true);}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
