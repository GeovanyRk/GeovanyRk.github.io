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
  const TRACKER='https://geoarmy.duckdns.org/api/fortnite-owner/v1';
  const LIVE_VIEWS=new Set(['mi-carrera','ranking','historial']);
  const ACTIONS=Object.freeze({profile:['GET','/profile','mi-carrera'],link:['POST','/link','mi-carrera'],unlink:['DELETE','/link','mi-carrera'],refresh:['POST','/refresh','mi-carrera'],leaderboard:['GET','/leaderboard','ranking'],history:['GET','/history','historial']});
  let frameChannel=null,frameUser=null,requests=new Set();
  function validResponse(action,d){
    if(!d||typeof d!=='object'||d.schema!==1||d.synthetic!==false||!d.sync||!['idle','syncing','ok','stale','error'].includes(d.sync.status))return false;
    if(action==='leaderboard')return Array.isArray(d.seasons)&&Array.isArray(d.players)&&d.players.length===0;
    if(!d.link||!['none','unverified'].includes(d.link.state)||(d.link.state==='unverified'&&(typeof d.link.epicName!=='string'||!d.link.epicName.trim())))return false;
    if(action==='history')return Array.isArray(d.seasons);
    return !!d.scopes&&Object.hasOwn(d.scopes,'season')&&Object.hasOwn(d.scopes,'lifetime')&&[d.scopes.season,d.scopes.lifetime].every(s=>s===null||(typeof s==='object'&&!Array.isArray(s)));
  }
  function safeMessage(status){
    return status===401||status===403?'Acceso OWNER no autorizado.':status===429?'Límite de actualización. Inténtalo más tarde.':status===404?'Cuenta o servicio no disponible.':status===400||status===409||status===422?'No se pudo completar la operación. Comprueba la cuenta Epic.':'El Tracker no está disponible. Inténtalo de nuevo.';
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
      const res=await fetch(TRACKER+route[1],{method:route[0],headers:{Accept:'application/json',Authorization:'Bearer '+s.access_token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal});
      if(!active())throw Error('session_changed');
      if(res.status===401||res.status===403){finish({ok:false,message:safeMessage(res.status)});++generation;clear();note('Acceso OWNER no autorizado. Comprueba tu sesión.',true);return;}
      if(!res.ok){finish({ok:false,message:safeMessage(res.status)});return;}
      const raw=await res.json(),current=await client.auth.getSession();
      if(!active()||current.error||current.data?.session?.user?.id!==uid||current.data?.session?.access_token!==s.access_token)throw Error('session_changed');
      if(!validResponse(d.action,raw)){finish({ok:false,message:'El Tracker devolvió un contrato de datos no compatible.'});return;}
      finish({ok:true,data:raw});
    }catch(e){finish({ok:false,message:e?.message==='session_changed'?'La sesión cambió. Vuelve a entrar.':'No se pudo conectar al Tracker. Reintenta.'});}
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
