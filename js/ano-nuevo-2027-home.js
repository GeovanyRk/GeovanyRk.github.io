/* GEO ARMY: selección de portada según calendario. Sin modos de prueba ni escrituras. */
(function(){
  'use strict';
  var season=window.GeoArmySeason;if(!season)return;
  var doc=document, $=id=>doc.getElementById(id), ny=season.id==='ano-nuevo-2027';
  var closed=$('gaWorld02Closed'), lab=$('gaNewYearLab');
  if(closed)closed.hidden=season.id!=='original';
  if(!ny||!lab)return;lab.hidden=false;
  var art=$('gaNyArt'), planet=$('gaNyPlanet');
  if(art&&planet){planet.addEventListener('load',()=>art.classList.add('ga-ny-ready'));planet.addEventListener('error',()=>art.classList.remove('ga-ny-ready'));planet.src='assets/planeta-ano-nuevo-2027.webp';if(planet.complete&&planet.naturalWidth)art.classList.add('ga-ny-ready');}
  var header=doc.querySelector('.v3-world-header');
  if(header&&season.exclusive)Array.from(header.childNodes).forEach(n=>{if(n.nodeType===3&&n.nodeValue.includes('Elige tu mundo'))n.nodeValue=' Año Nuevo 2027 ';});
  var services=$('gaNewYearServices');if(services)services.hidden=!season.exclusive;
  function mirror(sourceId,buttonId,allowed){
    var source=$(sourceId),button=$(buttonId);if(!source||!button)return;
    function sync(){button.hidden=!allowed(source);}
    sync();new MutationObserver(sync).observe(source,{attributes:true,attributeFilter:['hidden','style','aria-disabled','href','class']});
    button.addEventListener('click',()=>{if(allowed(source))source.click();});
  }
  mirror('gaPlusPin','gaNyPlusLink',p=>!p.hidden);
  mirror('gaModControlPin','gaNyModLink',p=>!p.hidden&&p.style.display!=='none');
  mirror('gafOwnerPortal','gaNyFortniteLink',p=>p.getAttribute('aria-disabled')==='false'||!!p.getAttribute('href')&&p.getAttribute('aria-disabled')!=='true');
  var target=Date.parse('2027-01-01T00:00:00-05:00'),fields=['d','h','m','s'].map(k=>lab.querySelector('[data-ny-unit="'+k+'"]'));
  function update(){var synced=window.GeoArmyNewYearWorld&&window.GeoArmyNewYearWorld.now();if(!Number.isFinite(synced))return;
    var secs=Math.max(0,Math.ceil((target-synced)/1000)), values=[Math.floor(secs/86400),Math.floor(secs/3600)%24,Math.floor(secs/60)%60,secs%60];fields.forEach((el,i)=>{if(el)el.textContent=String(values[i]).padStart(2,'0');});$('gaNyClockLabel').textContent=secs===0?'¡Bienvenido a 2027!':'Cuenta regresiva · medianoche de Nueva York';
  }
  update();setInterval(update,1000);doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)update();});
})();
