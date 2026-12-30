/* Calendario visual y enlace privado. El VPS valida OAuth. Conserva GeoArmySeason y sus fechas de eventos. */
(function () {
  'use strict';
  const start = Date.parse('2027-01-02T00:00:00-05:00');
  const end = Date.parse('2027-03-01T00:00:00-05:00');
  const root = document.documentElement;
  const page = document.currentScript.dataset.neonPage;
  const home = page === 'index';
  const active = () => Date.now() >= start && Date.now() < end;
  const initial = active();
  function ownerEntry(closed, city) {
    const pin = document.getElementById('gaModControlPin');
    const url = 'https://geoarmy.duckdns.org/neon-city/owner/';
    const link = document.createElement('a');
    link.referrerPolicy = 'no-referrer';
    link.style.cssText = 'display:block;color:inherit;text-decoration:none;pointer-events:auto';
    if (!city) {
      link.textContent = Date.now() < start ? 'NEON CITY · Acceso privado' : 'NEON CITY · Consultar ciudad';
      link.style.cssText += ';position:absolute;bottom:8px;left:50%;transform:translateX(-50%);z-index:5;white-space:nowrap;background:#09152b;color:#8dfbff;border:1px solid #47dbef;border-radius:20px;padding:8px 14px;font:600 13px system-ui';
    }
    function render() {
      const owner = pin?.dataset.controlRole === 'owner' && !pin.hidden;
      if (owner) link.href = url;
      else link.removeAttribute('href');
      if (!city) {
        if (owner) closed.parentElement.append(link);
        else link.remove();
        return;
      }
      const title = owner ? 'Entrar a NEON CITY' : 'NEON CITY · Próximamente';
      closed.setAttribute('aria-label',title);
      city.querySelector('p').textContent = owner ? 'ENTRAR A LA CIUDAD  ↗' : '🔒 PRÓXIMAMENTE';
      if (owner && !link.isConnected) {
        link.setAttribute('aria-label',title);
        link.style.width = '94%';link.style.display = 'grid';link.style.justifyItems = 'center';
        city.replaceWith(link);
        link.append(city);
        city.style.width = '100%';
      } else if (!owner && link.isConnected) {
        link.replaceWith(city);
        city.style.removeProperty('width');
      }
    }
    if (pin) new MutationObserver(render).observe(pin,{attributes:true,attributeFilter:['data-control-role','hidden']});
    render();
  }
  function mount() {
    const host = document.querySelector('.v3-page');
    if (!host) return;
    if (!home) { host.classList.add('neon-interior'); return; }
    const source = host.querySelector('.v3-globe-wrap picture source');
    if (source) source.srcset = 'assets/neon/tierra.webp';
    const closed = document.getElementById('gaWorld02Closed');
    if (!closed) return;
    const teaser = closed.querySelector('.world-02-teaser');
    if (!teaser) return;
    const city = document.createElement('div');
    city.className = 'ga-city';
    city.innerHTML = '<img width="840" height="840" alt="Rascacielos de neón" src="assets/neon/ciudad.webp"><p>EVENTO DE TEMPORADA</p><h3>NEON CITY</h3>';
    teaser.replaceWith(city);
    ownerEntry(closed,city);
  }
  if (initial) {
    root.setAttribute('data-ga-neon','enero-2027');
    const sheets = ['community'];
    if (home) sheets.push('home');
    if (page === 'misiones') sheets.push('misiones');
    sheets.forEach(name => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'css/seasons/neon-' + name + '.css?v=20270102';
      document.head.appendChild(link);
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',mount,{once:true});
    else mount();
  }
  if (home && !initial) {
    const setup = () => {
      const closed = document.getElementById('gaWorld02Closed');
      if (closed) ownerEntry(closed,null);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',setup,{once:true});
    else setup();
  }
  function check() {
    if (active() !== initial) { location.reload(); return; }
    const remaining = (initial ? end : start) - Date.now();
    if (remaining > 0) setTimeout(check,Math.min(remaining,86400000));
  }
  check();
  window.addEventListener('pageshow',() => { if (active() !== initial) location.reload(); });
})();
