/* GEO ARMY — Mundo 03: OWNER (Tracker autenticado) y Espíritus para miembros (modo PUBLIC), sin simuladores ni premios. */
(function(){
  'use strict';
  const RELEASE="6fc6f2d22364e0f726056c993c6a388d38b98f90";
  // Guardado de Espíritus por cuenta: SOLO se activa cuando el propietario autoriza y se aplican las migraciones 001→002→003 (wishlist: +004, members: +005).
  const SPIRITS_FEATURES=Object.freeze({enabled:true,wishlist:true,members:true});
  // Imágenes de Espíritus (alojadas en el sitio, WebP). Dos interruptores: este (requiere publicar) y el del servidor, spirit_images_set_v1 (efecto inmediato en la siguiente carga).
  const SPIRIT_IMAGES=Object.freeze({enabled:true,manifest:'https://geoarmy.tv/mundo-03/data/espiritus-images.json'});
  const FN='geoarmy-fortnite-owner-preview';
  const portal=document.getElementById('gafOwnerPortal');
  const root=document.getElementById('gafOwnerPreview');
  if(!portal&&!root)return;
  const view=root?root.dataset.view:'access';
  const allowedViews=['index','mi-carrera','espiritus'];
  if(root&&!allowedViews.includes(view))return;
  const message=root&&document.getElementById('gafOwnerMessage');
  const retry=root&&document.getElementById('gafOwnerRetry');
  let frame=null, generation=0, client;
  // El iframe mantiene origen opaco. Solo el padre usa la sesión existente.
  const TRACKER='https://geoarmy.duckdns.org/api/fortnite/v1';
  const TRACKER_VIEWS=new Set(['mi-carrera']);
  const LIVE_VIEWS=new Set([...TRACKER_VIEWS,'espiritus']);
  const ACTIONS=Object.freeze({profile:['GET','/profile','mi-carrera'],link:['POST','/link','mi-carrera'],unlink:['DELETE','/link','mi-carrera'],refresh:['POST','/refresh','mi-carrera'],'verify-status':['GET','/verify','mi-carrera'],'verify-start':['POST','/verify','mi-carrera']});
  let frameChannel=null,frameUser=null,frameRole=null,frameToken=null,requests=new Set();
  let checkingVisibleAccess=false;
  const afterEpic=view==='mi-carrera'&&new URLSearchParams(location.search).get('epic-return')==='1';
  let refreshAccount=null, refreshUntil=0;
  const refreshSeconds=uid=>refreshAccount===uid?Math.max(0,Math.ceil((refreshUntil-performance.now())/1000)):0;
  function waitForRefresh(uid,seconds){
    refreshUntil=Math.max(refreshAccount===uid?refreshUntil:0,performance.now()+seconds*1000);
    refreshAccount=uid;
  }
  function refreshDelay(header,serverDate){
    if(/^\d+$/u.test(header??'')){
      const seconds=Number(header);
      if(Number.isSafeInteger(seconds)&&seconds>0)return seconds;
    }
    const retry=Date.parse(header??''), reference=Date.parse(serverDate??'');
    return Number.isFinite(retry)&&Number.isFinite(reference)?Math.max(1,Math.ceil((retry-reference)/1000)):60;
  }
  function validResponse(action,d){
  const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
  const has=(x,k)=>Object.hasOwn(x,k);
  const date=x=>x===null||(typeof x==='string'&&Number.isFinite(Date.parse(x)));
  const stats=x=>object(x)&&['wins','kills','matches','deaths','kd','winRate','minutesPlayed'].every(k=>has(x,k)&&(x[k]===null||(typeof x[k]==='number'&&Number.isFinite(x[k])&&x[k]>=0&&(['kd','winRate'].includes(k)||Number.isInteger(x[k]))&&(k!=='winRate'||x[k]<=100))));
  const scope=x=>x===null||(object(x)&&typeof x.label==='string'&&stats(x.overall)&&object(x.modes)&&Object.keys(x.modes).every(k=>['solo','duo','trio','squad','ltm'].includes(k)&&stats(x.modes[k]))&&typeof x.observedAt==='string'&&date(x.observedAt)&&has(x,'sourceModifiedAt')&&date(x.sourceModifiedAt));
  const common=x=>object(x)&&x.schema===1&&x.source==='gateway'&&x.synthetic===false&&object(x.sync)&&['idle','syncing','ok','stale','error'].includes(x.sync.status)&&date(x.sync.lastUpdated)&&date(x.sync.lastAttempt)&&(!has(x.sync,'error')||(object(x.sync.error)&&['RATE_LIMITED','PROVIDER_ERROR','LOCAL_BUSY'].includes(x.sync.error.code)))&&object(x.availability)&&['unlinked','pending','resolved'].includes(x.availability.identity)&&['pending','available'].includes(x.availability.season)&&['pending','available'].includes(x.availability.lifetime)&&[null,'transition_unconfirmed','provider_pending'].includes(x.availability.seasonReason)&&['unconfigured','ready','pending','RATE_LIMITED','PROVIDER_ERROR','LOCAL_BUSY'].includes(x.availability.provider)&&['request_only','volatile_authorized'].includes(x.availability.retention)&&typeof x.availability.epicOAuth==='string'&&x.availability.epicOAuth.length<=80;
  const link=x=>object(x.link)&&x.privacy===null&&((x.link.state==='none'&&x.link.epicName===null&&x.availability.identity==='unlinked')||(x.link.state==='unverified'&&typeof x.link.epicName==='string'&&x.link.epicName.trim().length>0&&['pending','resolved'].includes(x.availability.identity)));
  const history=x=>common(x)&&link(x)&&Array.isArray(x.seasons)&&x.seasons.length<=1&&x.seasons.every(s=>object(s)&&s.id==='infinite-s1'&&typeof s.label==='string'&&s.status==='current'&&s.completeness==='provisional'&&s.basis==='season'&&date(s.startedAt)&&date(s.recordedTo)&&s.recordedFrom===null&&Array.isArray(s.series)&&s.series.length===0&&['pending','available'].includes(s.availability)&&scope(s.scope)&&(s.scope===null||(x.availability.season==='available'&&s.availability==='available'&&x.link.state==='unverified')));
  if(!common(d))return false;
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
  if(action==='link')return d.availability.identity==='resolved'&&!d.refresh.polled&&!d.scopes.season&&!d.scopes.lifetime;
  return false;
}
  function displaySync(d){
  const code=d.sync?.error?.code;
  if(!code)return d;
  return {...d,sync:{...d.sync,error:{code,message:code==='RATE_LIMITED'?'Límite de consultas. Respeta el intervalo de actualización.':code==='LOCAL_BUSY'?'El Tracker está ocupado. Inténtalo más tarde.':'El proveedor no devolvió estadísticas. Inténtalo más tarde.'}}};
}
  function validVerification(d){
 return !!d&&typeof d==='object'&&d.schema===1&&d.rankingEligible===false&&(
 (d.state==='link_required'&&d.epicName===null&&d.verifiedAt===null)||
 (['unverified','verified'].includes(d.state)&&typeof d.epicName==='string'&&d.epicName.trim().length>0&&d.epicName.length<=128&&
 (d.state==='unverified'?d.verifiedAt===null:typeof d.verifiedAt==='string'&&Number.isFinite(Date.parse(d.verifiedAt))&&new Date(d.verifiedAt).toISOString()===d.verifiedAt)));
}
  function validAuthorize(d){
 const prefix='https://www.epicgames.com/id/authorize?';
 if(!d||typeof d.authorizeUrl!=='string'||!d.authorizeUrl.startsWith(prefix)||d.authorizeUrl.length>4096||/[\s\\#\x00-\x1f\x7f]/.test(d.authorizeUrl)||!Number.isInteger(d.expiresIn)||d.expiresIn<1||d.expiresIn>600)return false;
 try{
 const params=d.authorizeUrl.slice(prefix.length).split('&').map(x=>{const i=x.indexOf('=');return [decodeURIComponent((i<0?x:x.slice(0,i)).replace(/\+/g,' ')),decodeURIComponent((i<0?'':x.slice(i+1)).replace(/\+/g,' '))];});
 const redirect=params.filter(x=>x[0]==='redirect_uri'),state=params.filter(x=>x[0]==='state');
 return redirect.length===1&&redirect[0][1]==='https://geoarmy.tv/auth/fortnite-epic/callback/'&&state.length===1&&!!state[0][1];
 }catch{return false;}
}
  function epicError(code,status,retry){
 const map={EPIC_OAUTH_CALLBACK_INVALID:'La respuesta de Epic no es válida. Inicia de nuevo.',EPIC_OAUTH_STATE_INVALID:'La verificación venció, ya se utilizó o la sesión cambió. Inicia de nuevo.',GEOARMY_AUTH_REQUIRED:'Tu sesión GEO ARMY cambió o venció. Inicia sesión y comienza de nuevo.',TWITCH_REQUIRED:'Necesitas una sesión de Twitch en GEO ARMY.',GEOARMY_PROFILE_REQUIRED:'Necesitas un perfil de miembro GEO ARMY.',ORIGIN_FORBIDDEN:'Origen no autorizado.',EPIC_RESOLVED_LINK_REQUIRED:'Primero vincula una cuenta Epic que el Tracker pueda resolver.',EPIC_IDENTITY_MISMATCH:'La cuenta autorizada en Epic no coincide con tu cuenta vinculada.',EPIC_LINK_CHANGED:'La cuenta vinculada cambió durante la verificación. Inicia de nuevo.',EPIC_OAUTH_IN_PROGRESS:'Ya hay una verificación en curso. Vuelve a comprobar el estado.',EPIC_OAUTH_PENDING:'La verificación de Epic todavía no está disponible.',EPIC_IDENTITY_UNAVAILABLE:'Epic no pudo confirmar la identidad ahora. Inténtalo más tarde.',REQUEST_TOO_LARGE:'La respuesta de Epic supera el tamaño permitido.',JSON_REQUIRED:'La respuesta de Epic no tiene un formato válido.'};
 if(status===429){const n=Number(retry);return Number.isFinite(n)&&n>0?'Límite de consultas. Espera al menos '+Math.ceil(n)+' segundos.':'Límite de consultas. Inténtalo más tarde.';}
 return Object.hasOwn(map,code)?map[code]:status===401?'La sesión GEO ARMY no está disponible.':status===403?'Acceso no autorizado.':'La verificación de Epic no está disponible ahora.';
}
  function liveHtml(html,channel){
    if(!LIVE_VIEWS.has(view))return html;
    const old="script-src 'none'; form-action 'none'; base-uri 'none'";
    if(html.split(old).length!==2||/<script\b/i.test(html)||!html.includes('</body>'))throw Error('unexpected_preview');
    const cfg=view==='espiritus'?'<script nonce="'+channel+'">window.GAF_SPIRITS_FEATURES='+JSON.stringify(SPIRITS_FEATURES)+';window.GAF_SPIRITS_ODDS_OWNER='+JSON.stringify(frameRole==='owner')+';window.GAF_ASSET_BASE="https://geoarmy.tv/mundo-03/";window.GAF_SHARE_LOGO="https://geoarmy.tv/logo.png";<\/script>\n':'';
    return html.replace(old,"script-src 'nonce-"+channel+"'; form-action 'none'; base-uri 'none'")
      .replace('</body>',cfg+'<script nonce="'+channel+'" data-channel="'+channel+'" src="https://geoarmy.tv/js/fortnite-owner-ui-v1/'+view+'.js?v='+(view==='espiritus'?'20261208-odds1':view==='mi-carrera'?'20261227-infinite4':'20261205-s1')+'"><\/script>\n</body>');
  }
  async function trackerMessage(event){
    const d=event.data,port=event.ports&&event.ports[0];
    if(!port||!d||d.type!=='gaf-owner-tracker'||!frame||event.source!==frame.contentWindow||event.origin!=='null'||d.channel!==frameChannel||!TRACKER_VIEWS.has(view))return;
    const route=Object.hasOwn(ACTIONS,d.action)?ACTIONS[d.action]:null;
    const oauth=d.action==='verify-status'||d.action==='verify-start';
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
      // OWNER-only initial web trial; the gateway remains the authority for identity and session binding.
      if(oauth){
        const owner=await client.rpc('ga_is_my_owner_v1');
        if(!active())throw Error('session_changed');
        if(owner.error||owner.data!==true){finish({ok:true,data:{allowed:false}});return;}
        const still=await client.auth.getSession();
        if(!active()||still.error||still.data?.session?.access_token!==s.access_token)throw Error('session_changed');
      }
      // Request-only: never persist readings; only this frame receives the active response.
      const send=async(method,path,payload)=>{
        if(path==='/refresh'&&refreshSeconds(uid)){
          throw Object.assign(Error('Espera antes de actualizar de nuevo.'),{status:429,code:'REFRESH_RATE_LIMITED',known:true});
        }
        const res=await fetch(TRACKER+path,{method,headers:{Accept:'application/json',Authorization:'Bearer '+s.access_token,...(payload?{'Content-Type':'application/json'}:{})},...(payload?{body:JSON.stringify(payload)}:{}),credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal});
        if(!active())throw Error('session_changed');
        if(!res.ok){
          const retry=res.headers.get('Retry-After');
          let msg=safeMessage(res.status,retry),code;
          if(path.startsWith('/verify')||(path==='/refresh'&&res.status===429)){
            let err;try{err=await res.json();}catch{}
            if(path.startsWith('/verify'))msg=epicError(err?.code,res.status,retry);
            else if(err?.code==='REFRESH_RATE_LIMITED'){
              code=err.code;
              waitForRefresh(uid,refreshDelay(retry,res.headers.get('Date')));
            }
          }
          throw Object.assign(Error(msg),{status:res.status,known:true,code});
        }
        if(method==='DELETE'&&path==='/verify'){
          if(res.status!==204)throw Object.assign(Error('No se pudo retirar la verificación anterior.'),{known:true});
          return null;
        }
        const raw=await res.json();
        if((path==='/refresh'||path==='/link')&&raw.refresh?.polled===true)waitForRefresh(uid,60);
        return raw;
      };
      if(d.action==='link'||d.action==='unlink'){
        // Revoke temporary Epic proof only for OWNER; members cannot access OAuth.
        // Confirm current server-side role, fail closed on RPC errors or stale frame roles.
        const owner=await client.rpc('ga_is_my_owner_v1');
        if(!active()||owner.error||typeof owner.data!=='boolean'||(owner.data?'owner':'member')!==frameRole)throw Error('session_changed');
        const beforeRevoke=await client.auth.getSession();
        if(!active()||beforeRevoke.error||beforeRevoke.data?.session?.access_token!==s.access_token)throw Error('session_changed');
        if(owner.data===true)await send('DELETE','/verify');
        const beforeChange=await client.auth.getSession();
        if(!active()||beforeChange.error||beforeChange.data?.session?.access_token!==s.access_token)throw Error('session_changed');
      }
      let raw=await send(route[0],route[1],body);
      if(oauth){
        const current=await client.auth.getSession();
        if(!active()||current.error||current.data?.session?.user?.id!==uid||current.data?.session?.access_token!==s.access_token)throw Error('session_changed');
        if(d.action==='verify-status'){
          if(!validVerification(raw))throw Object.assign(Error('Respuesta de verificación no compatible.'),{known:true});
          finish({ok:true,data:{allowed:true,verification:{schema:1,state:raw.state,verifiedAt:raw.verifiedAt,epicName:raw.epicName,rankingEligible:false}}});return;
        }
        if(!validAuthorize(raw))throw Object.assign(Error('Epic devolvió una dirección de autorización no válida.'),{known:true});
        finish({ok:true,data:{started:true}});
        window.location.assign(raw.authorizeUrl);return;
      }
      if(!validResponse(d.action,raw))throw Object.assign(Error('El Tracker devolvió un contrato de datos no compatible.'),{known:true});
      let refreshDeferred=false;
      if(shouldRead(d.action,raw)&&!(afterEpic&&d.action==='profile')){
        if(refreshSeconds(uid)){
          refreshDeferred=true;
        }else try{
          const fresh=await send('POST','/refresh');
          if(!validResponse('refresh',fresh)||fresh.link.epicName!==raw.link.epicName)throw Object.assign(Error('El Tracker devolvió una lectura no compatible.'),{known:true});
          raw=fresh;
        }catch(e){
          if(e.status===401||e.status===403||e.message==='session_changed'||!active()||controller.signal.aborted||e.status===409||!e.known)throw e;
          if(e.code==='REFRESH_RATE_LIMITED')refreshDeferred=true;
          else raw={...raw,sync:{...raw.sync,status:'error',error:{code:e.status===429?'RATE_LIMITED':'PROVIDER_ERROR',message:e.message}}};
        }
      }
      const current=await client.auth.getSession();
      if(!active()||current.error||current.data?.session?.user?.id!==uid||current.data?.session?.access_token!==s.access_token)throw Error('session_changed');
      finish({ok:true,data:raw.sync?.error?.message?raw:displaySync(raw),retryAfter:refreshSeconds(uid),refreshDeferred});
    }catch(e){
      if(e?.code==='REFRESH_RATE_LIMITED'&&active()){
        finish({ok:false,code:e.code,retryAfter:refreshSeconds(uid)||60,message:'Espera antes de actualizar de nuevo.'});
      }else finish({ok:false,message:e?.message==='session_changed'?'La sesión cambió. Vuelve a entrar.':e?.known?e.message:'No se pudo conectar al Tracker. Reintenta.'});
      if(!oauth&&(e?.status===401||e?.status===403)){++generation;clear();note(safeMessage(e.status),true);}
    }
    finally{clearTimeout(timer);requests.delete(controller);}
  }
  if(root&&TRACKER_VIEWS.has(view))window.addEventListener('message',trackerMessage);
  // ---- Puente de Espíritus: el iframe aislado no tiene sesión ni red; solo este padre llama a las RPC, con acciones y datos validados. ----
  const SP_ID=/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/,SP_DEV=/^[A-Za-z0-9_-]{1,64}$/,SP_UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const SP_ACTIONS=new Set(['session','get','save','sharing-get','sharing-set','members','member']);
  let spQueue=Promise.resolve();
  const spErr=(code,message)=>Object.assign(new Error(message||code),{spCode:code});
  function spMap(e){
    if(e&&e.spCode)return e;
    const msg=String((e&&e.message)||''),code=String((e&&e.code)||''),st=e&&e.status;
    if(msg==='not_authenticated'||msg==='session_changed'||code==='28000'||st===401||code==='PGRST301'||/jwt|not authenticated|invalid token/i.test(msg))return spErr('auth','auth');
    if(msg==='forbidden'||code==='42501'||st===403)return spErr('unavailable','unavailable');
    if(msg==='rate_limited'||code==='rate_limited'||st===429)return spErr('rate','rate');
    if(msg==='collection_limit'||code==='54000')return spErr('limit','limit');
    if(/^(invalid_|too_many_changes)/.test(msg)||code==='22023')return spErr('invalid','invalid');
    if(/failed to fetch|networkerror|network request failed|load failed|timeout|aborted/i.test(msg)||st===0||st===502||st===503||st===504)return spErr('network','network');
    return spErr('server','server');
  }
  async function spSession(uid){
    const r=await client.auth.getSession(),s=r.data&&r.data.session;
    if(r.error||!s||!s.access_token||!s.user||s.user.id!==uid)throw spErr('auth','session_changed');
    let claims;try{claims=JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));}catch{throw spErr('auth','session_changed');}
    if(claims.sub!==uid||typeof claims.session_id!=='string')throw spErr('auth','session_changed');
    return claims.session_id;
  }
  const spRows=l=>(Array.isArray(l)?l:[]).filter(r=>r&&typeof r.season==='string'&&typeof r.spirit==='string'&&typeof r.variant==='string')
    .map(r=>({season:r.season,spirit:r.spirit,variant:r.variant,owned:r.owned===true,mastered:r.mastered===true,wished:r.wished===true,rev:Number(r.rev)||0,updated_at:typeof r.updated_at==='string'?r.updated_at:null}));
  async function spRpc(name,args){
    const res=await client.rpc(name,args);
    if(res.error)throw res.error;
    const d=res.data||{};
    if(d.code==='rate_limited')throw spErr('rate','rate');
    if(d.code==='not_available')throw spErr('unavailable','not_available');
    if(typeof d.code==='string'&&d.code==='54000')throw spErr('limit','limit');
    if(typeof d.code==='string'&&d.code==='22023')throw spErr('invalid','invalid');
    return d;
  }
  async function spiritsRun(action,body,uid){
    const F=SPIRITS_FEATURES;
    if(action==='session')return {userId:uid};
    if(F.enabled!==true)throw spErr('server','disabled');
    if(action==='get'){await spSession(uid);const d=await spRpc('spirit_collection_get');if(!Array.isArray(d.rows))throw spErr('server','server');return {rows:spRows(d.rows),serverTime:d.server_time||null};}
    if(action==='save'){
      const ch=body&&body.changes;
      if(!Array.isArray(ch)||ch.length>500||body.expectedUser!==uid||(body.device!==null&&!(typeof body.device==='string'&&SP_DEV.test(body.device))))throw spErr('invalid','invalid');
      const clean=ch.map(c=>{
        if(!c||typeof c!=='object'||!SP_ID.test(String(c.season))||!SP_ID.test(String(c.spirit))||!SP_ID.test(String(c.variant))||typeof c.owned!=='boolean'||typeof c.mastered!=='boolean'||!Number.isInteger(c.base_rev)||c.base_rev<0||c.base_rev>1e9||('wished' in c&&typeof c.wished!=='boolean'))throw spErr('invalid','invalid');
        const o={season:c.season,spirit:c.spirit,variant:c.variant,owned:c.owned,mastered:c.mastered,base_rev:c.base_rev};
        if(F.wishlist===true&&'wished' in c)o.wished=c.wished;
        return o;
      });
      const first=await spSession(uid),applied=[],conflicts=[];let serverTime=null;
      try{
        for(let i=0;i<clean.length;i+=200){
          const sid=await spSession(uid);if(sid!==first)throw spErr('auth','session_changed');
          const d=await spRpc('spirit_collection_save',{p_changes:clean.slice(i,i+200),p_expected_user:uid,p_expected_session:sid,p_device:body.device});
          if(!Array.isArray(d.applied)||!Array.isArray(d.conflicts))throw spErr('server','server');
          applied.push(...spRows(d.applied));conflicts.push(...spRows(d.conflicts));serverTime=d.server_time||serverTime;
        }
      }catch(e){const m=spMap(e);if(applied.length||conflicts.length)m.spPartial={applied,conflicts};throw m;}
      return {applied,conflicts,serverTime};
    }
    if(F.members!==true||F.wishlist!==true)throw spErr('server','disabled');
    if(action==='sharing-get'){await spSession(uid);const d=await spRpc('spirit_wishlist_sharing_get');return {enabled:d.enabled===true};}
    if(action==='sharing-set'){
      if(!body||typeof body.enabled!=='boolean'||body.expectedUser!==uid)throw spErr('invalid','invalid');
      const sid=await spSession(uid),d=await spRpc('spirit_wishlist_sharing_set',{p_enabled:body.enabled,p_expected_user:uid,p_expected_session:sid});
      if(typeof d.enabled!=='boolean')throw spErr('server','server');return {enabled:d.enabled};
    }
    if(action==='members'){await spSession(uid);const d=await spRpc('spirit_wishlist_members');if(!Array.isArray(d.members))throw spErr('server','server');
      return {members:d.members.filter(m=>m&&SP_UUID.test(String(m.id))).slice(0,200).map(m=>({id:m.id,name:String(m.name||'Miembro').slice(0,60),avatar:typeof m.avatar==='string'&&/^https:\/\//.test(m.avatar)&&m.avatar.length<=400?m.avatar:null,wished:Math.max(0,Number(m.wished)||0)}))};}
    if(action==='member'){
      if(!body||typeof body.member!=='string'||!SP_UUID.test(body.member))throw spErr('invalid','invalid');
      await spSession(uid);const d=await spRpc('spirit_wishlist_member_get',{p_member:body.member});
      if(!d.member||!SP_UUID.test(String(d.member.id))||!Array.isArray(d.rows))throw spErr('server','server');
      return {member:{id:d.member.id,name:String(d.member.name||'Miembro').slice(0,60),avatar:typeof d.member.avatar==='string'&&/^https:\/\//.test(d.member.avatar)&&d.member.avatar.length<=400?d.member.avatar:null},
        rows:d.rows.filter(r=>r&&SP_ID.test(String(r.season))&&SP_ID.test(String(r.spirit))&&SP_ID.test(String(r.variant))).slice(0,5000).map(r=>({season:r.season,spirit:r.spirit,variant:r.variant}))};
    }
    throw spErr('invalid','invalid');
  }
  function spiritsMessage(event){
    const d=event.data,port=event.ports&&event.ports[0];
    if(!port||!d||d.type!=='gaf-owner-spirits'||!frame||event.source!==frame.contentWindow||event.origin!=='null'||d.channel!==frameChannel||view!=='espiritus')return;
    const finish=p=>{try{port.postMessage(p);}catch{}finally{port.close();}};
    if(typeof d.action!=='string'||!SP_ACTIONS.has(d.action)){finish({ok:false,code:'invalid',message:'Acción no permitida.'});return;}
    const g=generation,uid=frameUser;
    spQueue=spQueue.then(async()=>{
      if(g!==generation||!frame||frameUser!==uid){finish({ok:false,code:'auth',message:'La sesión cambió.'});return;}
      const timer=new Promise((_,rej)=>setTimeout(()=>rej(spErr('network','timeout')),25000));
      try{
        const data=await Promise.race([spiritsRun(d.action,d.body,uid),timer]);
        if(g!==generation||!frame||frameUser!==uid)throw spErr('auth','session_changed');
        finish({ok:true,data});
      }catch(e){
        const m=spMap(e);
        if(m.spCode==='auth'&&g===generation){++generation;clear();note('Acceso no autorizado. Comprueba tu sesión.',true);}
        finish({ok:false,code:m.spCode,message:m.spCode,...(m.spPartial?{partial:m.spPartial}:{})});
      }
    });
  }
  if(root&&view==='espiritus')window.addEventListener('message',spiritsMessage);
  function clear(){
    requests.forEach(c=>c.abort());requests.clear();frameChannel=null;frameUser=null;frameRole=null;frameToken=null;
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
  // Espíritus: el catálogo vigente vive en el servidor (importado de FN Api). Se lee con la sesión del miembro (candado de acceso en la base de datos)
  // y se coloca en el HTML antes de crear el iframe aislado; si falla, la vista usa su catálogo mínimo incrustado.
  // Asigna a cada combinación espíritu–variante su imagen alojada (manifiesto publicado por tools/sync-espiritus-images.mjs). Sin manifiesto válido no cambia nada.
  async function attachImages(cat){
    try{
      const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),6000);
      const r=await fetch(SPIRIT_IMAGES.manifest,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:ctl.signal});
      clearTimeout(t);
      if(!r.ok)return;
      const m=await r.json();
      if(!m||m.schema!==1||!m.items||typeof m.items!=='object')return;
      const OK=/^assets\/espiritus\/[a-z0-9][a-z0-9_-]*\.webp$/,day=typeof m.generated==='string'?m.generated.slice(0,10):'';
      for(const s of cat.seasons){
        if(!s||!Array.isArray(s.spirits))continue;
        let any=false;
        for(const sp of s.spirits){
          if(!sp||typeof sp.id!=='string'||!Array.isArray(sp.variants))continue;
          for(const v of sp.variants){
            if(!v||typeof v.variant!=='string')continue;
            const k=sp.id+'-'+v.variant,e=Object.hasOwn(m.items,k)?m.items[k]:null;
            if(e&&typeof e.file==='string'&&OK.test(e.file)){v.image=e.file;any=true;}
          }
        }
        if(any)s.imageCredit={owner:'Epic Games, Inc',source:'FN Api (fn-api.cc).',permission:'Uso no comercial bajo la política de contenido de fans de Epic. Material no oficial.',checked:/^\d{4}-\d{2}-\d{2}$/.test(day)?day:''};
      }
    }catch{}
  }
  async function withServerCatalog(html){
    if(view!=='espiritus'||SPIRITS_FEATURES.enabled!==true)return html;
    try{
      const res=await client.rpc('spirit_catalog_v1');
      const cat=res&&!res.error&&res.data&&res.data.catalog;
      if(!cat||typeof cat!=='object'||cat.schema!==3||!Array.isArray(cat.seasons))return html;
      if(SPIRIT_IMAGES.enabled===true&&res.data.images&&res.data.images.enabled===true)await attachImages(cat);
      const json=JSON.stringify(cat);
      if(json.length>1500000)return html;
      const open='<div id="gafCatalog" hidden>',a=html.indexOf(open),b=a<0?-1:html.indexOf('</div>',a);
      if(a<0||b<0||html.indexOf(open,a+1)>=0)return html;
      return html.slice(0,a+open.length)+json.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+html.slice(b);
    }catch{return html;}
  }
  // Retiro de secciones del Mundo 03. El HTML autorizado conserva la revisión de servidor.
  function retireScenarioPins(html){
    const retired=/<(a|button)\b[^>]*\bclass=(["'])[^"']*\bm3f-pin--(?:ranking|historial|colecciones)(?=[\s"'])[^"']*\2[^>]*>[\s\S]*?<\/\1>/gi;
    const pinsCss='<style id="gaf-infinite-four-pins">'+
      '@media not all and (min-aspect-ratio:7/5){.m3f-pins{min-height:330px}.m3f-pins .m3f-pin--carrera{--mx:27%;--my:23%}.m3f-pins .m3f-pin--espiritus{--mx:73%;--my:23%}.m3f-pins .m3f-pin--misiones{--mx:27%;--my:68%}.m3f-pins .m3f-pin--competencias{--mx:73%;--my:68%}}'+
      '@media (min-aspect-ratio:7/5){.m3f-pins .m3f-pin--carrera{--x:31%;--y:37%}.m3f-pins .m3f-pin--espiritus{--x:69%;--y:37%}.m3f-pins .m3f-pin--misiones{--x:31%;--y:69%}.m3f-pins .m3f-pin--competencias{--x:69%;--y:69%}}'+
      '</style>';
    return html.replace(retired,'').replace('</head>',pinsCss+'</head>');
  }
  async function refresh({keepFrame=false}={}){
    const previous=keepFrame?frame:null;
    let g=previous?generation:++generation;
    if(!previous){clear();note('Comprobando acceso anticipado…',false);}
    try{
      const first=await client.auth.getSession();
      if(g!==generation)return;
      const session=first.data&&first.data.session;
      if(first.error||!session||!session.user||!session.access_token){
        clear();note('Mundo 03 · Próximamente. Inicia sesión desde la portada para entrar.',true);return;
      }
      const result=await client.functions.invoke(FN,{body:{view},headers:{Authorization:'Bearer '+session.access_token}});
      if(g!==generation)return;
      const current=await client.auth.getSession();
      if(g!==generation)return;
      if(current.error||!current.data.session||current.data.session.user.id!==session.user.id||current.data.session.access_token!==session.access_token){
        clear();note('La sesión cambió. Vuelve a comprobar el acceso.',true);return;
      }
      if(result.error||!result.data||result.data.release!==RELEASE){
        clear();note('Mundo 03 · Próximamente. Esta sección aún no está abierta.',true);return;
      }
      if(portal&&result.data.allowed===true){
        // Toda sesión autorizada entra al mismo escenario; el rol no se anuncia en la portada.
        portal.href='/mundo-03/index.html';
        portal.removeAttribute('aria-disabled');
        portal.classList.remove('m3f-entry--locked');
        const s=portal.querySelector('.m3f-status');if(s)s.textContent='ABIERTO';
      }else if(root&&result.data.allowed!==false&&typeof result.data.html==='string'&&result.data.html.startsWith('<!DOCTYPE html>')){
        const nextRole=result.data.role??null;
        if(previous&&previous===frame&&frameUser===session.user.id&&frameRole===nextRole)return;
        if(previous){g=++generation;clear();}
        let pageHtml=await withServerCatalog(result.data.html);
        // Keep the existing mission pin locked for members. Only the server-authorized owner receives the link.
        if(view==='index'){
          pageHtml=retireScenarioPins(pageHtml);
          pageHtml=pageHtml.replace(/<button\b[^>]*class="m3f-pin m3f-pin--misiones is-soon"[^>]*>[\s\S]*?<\/button>/,pin=>{
            let p=pin.replace('>Misiones<','>Desafíos<').replace('Misiones: próximamente','Desafíos: próximamente');
            if(nextRole!=='owner')return p;
            return p.replace(/^<button\b[^>]*>/,'<a class="m3f-pin m3f-pin--misiones" href="https://geoarmy.tv/mundo-03/desafios.html" target="_top">').replace(/<span class="m3f-pin-soon">[^<]*<\/span>/,'').replace(/<\/button>$/,'</a>');
          });
        }
        if(g!==generation)return;
        frame=document.createElement('iframe');
        frame.title='GEO ARMY · Mundo 03 Fortnite';
        const live=LIVE_VIEWS.has(view);
        frame.setAttribute('sandbox',view==='espiritus'?'allow-scripts allow-downloads allow-top-navigation-by-user-activation':live?'allow-scripts allow-forms allow-top-navigation-by-user-activation':'allow-top-navigation-by-user-activation');
        if(view==='espiritus')frame.setAttribute('allow','clipboard-write; web-share');
        frame.setAttribute('referrerpolicy','no-referrer');
        frame.className='gaf-owner-frame';
        frameChannel=live?Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join(''):null;
        frameUser=session.user.id;
        frameRole=nextRole;
        frameToken=session.access_token;
        frame.srcdoc=live?liveHtml(pageHtml,frameChannel):pageHtml;
        document.body.appendChild(frame);
        root.hidden=true;
      }else {clear();note('Mundo 03 · Próximamente.',true);}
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
        if(event==='SIGNED_IN'&&frame&&s?.user?.id===frameUser&&s.access_token===frameToken)return;
        ++generation;clear();
        if(!s||event==='SIGNED_OUT'){note('Mundo 03 · Próximamente. Inicia sesión desde la portada para entrar.',true);return;}
        setTimeout(refresh,0);
      });
      document.addEventListener('visibilitychange',async()=>{
        if(document.visibilityState!=='visible'||checkingVisibleAccess)return;
        checkingVisibleAccess=true;
        try{await refresh({keepFrame:true});}finally{checkingVisibleAccess=false;}
      });
      refresh();
    }catch(e){clear();note('No se pudo comprobar el acceso.',true);}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
