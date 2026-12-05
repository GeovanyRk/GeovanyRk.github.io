/* GEO ARMY — acceso anticipado OWNER de solo lectura. No guarda datos ni usa simuladores. */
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
  function clear(){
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
        frame.setAttribute('sandbox','allow-top-navigation-by-user-activation');
        frame.setAttribute('referrerpolicy','no-referrer');
        frame.className='gaf-owner-frame';
        frame.srcdoc=result.data.html;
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
