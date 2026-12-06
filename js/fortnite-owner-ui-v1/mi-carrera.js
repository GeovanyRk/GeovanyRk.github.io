/* Mundo 03 — Fortnite · Modelo de datos de «Mi carrera» (contrato normalizado, v1)
   Es la ÚNICA forma de datos que entiende la interfaz (js/mi-carrera.js). Cualquier origen (datos de prueba, gateway del
   Fortnite Tracker, otro) se conecta escribiendo un adaptador que devuelva un Profile con esta forma.

   Profile = {
     schema: 1,
     source: 'mock' | 'gateway' | string,          // quién lo produjo (se muestra en «Estado de sincronización»)
     synthetic: boolean,                            // true => la interfaz marca TODO como TEST
     link:   { state: 'none' | 'unverified' | 'verified', epicName: string | null },
     privacy:{ stats: 'public' | 'private' } | null,
     sync:   { status: 'idle' | 'syncing' | 'ok' | 'stale' | 'error',
               lastUpdated: ISO-8601 | null,    // última sincronización CORRECTA (con estadísticas obtenidas)
               lastAttempt?: ISO-8601 | null,   // último intento, correcto o no (para distinguirlo del anterior)
               error?: { code: string, message: string } },
     battlePass: { level: number, progress?: number (0-100) } | null,   // solo temporada actual
     scopes: { season: Scope | null, lifetime: Scope | null }
   }
   Scope = { label: string, overall: Stats | null, modes: { solo?: Stats, duo?: Stats, trio?: Stats, squad?: Stats, ltm?: Stats } }
   Stats = { wins, kills, matches, deaths, kd, winRate (0-100), minutesPlayed }   // number | null cada una

   NO forma parte del contrato (la API no lo proporciona): coronas, cofres abiertos, historial individual de partidas,
   monedas/recompensas. No añadirlos aquí sin que el origen real los entregue. */
(function () {
  'use strict';
  var NS = (window.GeoArmyFortnite = window.GeoArmyFortnite || {});
  NS.adapters = NS.adapters || {};
  NS.SCHEMA = 1;
  /* Si el adaptador dice «ok» pero lastUpdated es más viejo que esto, la interfaz lo trata como «desactualizado».
     Criterio provisional (ajustable): el origen real puede marcar 'stale' por su cuenta. */
  NS.STALE_AFTER_MS = 48 * 3600 * 1000;

  NS.MODES = [
    { key: 'solo', label: 'Solo' },
    { key: 'duo', label: 'Dúo' },
    { key: 'trio', label: 'Tríos' },
    { key: 'squad', label: 'Escuadras' },
    { key: 'ltm', label: 'Tiempo limitado' }
  ];
  var STAT_KEYS = ['wins', 'kills', 'matches', 'deaths', 'kd', 'winRate', 'minutesPlayed'];
  var LINK = ['none', 'unverified', 'verified'];
  var SYNC = ['idle', 'syncing', 'ok', 'stale', 'error'];

  function num(v) {
    if (v === null || v === undefined || v === '') return null;
    v = Number(v);
    return isFinite(v) && v >= 0 ? v : null;
  }
  function normStats(s) {
    if (!s || typeof s !== 'object') return null;
    var o = {};
    STAT_KEYS.forEach(function (k) { o[k] = num(s[k]); });
    // Solo se calculan K/D y % de victorias cuando el origen no los trae pero sí trae sus ingredientes; nada más se inventa.
    if (o.kd === null && o.kills !== null && o.deaths) o.kd = o.kills / o.deaths;
    if (o.winRate === null && o.wins !== null && o.matches) o.winRate = (o.wins / o.matches) * 100;
    return o;
  }
  function normScope(sc) {
    if (!sc || typeof sc !== 'object') return null;
    var modes = {};
    NS.MODES.forEach(function (m) {
      var st = normStats(sc.modes && sc.modes[m.key]);
      if (st) modes[m.key] = st;
    });
    var overall = normStats(sc.overall);
    if (!overall && !Object.keys(modes).length) return null;
    return { label: String(sc.label || ''), overall: overall, modes: modes };
  }

  /* Estado de sincronización (idéntico en Profile y en Leaderboard). */
  function normSync(sync) {
    sync = sync && typeof sync === 'object' ? sync : {};
    var o = {
      status: SYNC.indexOf(sync.status) >= 0 ? sync.status : 'error',
      lastUpdated: sync.lastUpdated && !isNaN(Date.parse(sync.lastUpdated)) ? new Date(sync.lastUpdated).toISOString() : null,
      lastAttempt: sync.lastAttempt && !isNaN(Date.parse(sync.lastAttempt)) ? new Date(sync.lastAttempt).toISOString() : null
    };
    if (sync.error) o.error = { code: String(sync.error.code || 'ERROR'), message: String(sync.error.message || 'Error desconocido') };
    return o;
  }
  // Piezas compartidas con el Ranking (js/fortnite-ranking.js): una sola definición de «estadísticas», «periodo» y «sincronización».
  NS.normStats = normStats; NS.normScope = normScope; NS.normSync = normSync;

  /** Valida y completa un Profile venido de cualquier adaptador. Nunca lanza: lo dudoso pasa a null/'error'. */
  NS.normalizeProfile = function (raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var link = raw.link || {};
    var sync = raw.sync || {};
    var bp = raw.battlePass && num(raw.battlePass.level) !== null
      ? { level: num(raw.battlePass.level), progress: num(raw.battlePass.progress) } : null;
    if (bp && bp.progress !== null) bp.progress = Math.min(100, bp.progress);
    var out = {
      schema: NS.SCHEMA,
      source: String(raw.source || 'desconocido'),
      synthetic: raw.synthetic === true,
      link: {
        state: LINK.indexOf(link.state) >= 0 ? link.state : 'none',
        epicName: link.epicName ? String(link.epicName) : null
      },
      privacy: raw.privacy && raw.privacy.stats === 'private' ? { stats: 'private' } : (raw.privacy ? { stats: 'public' } : null),
      sync: normSync(sync),
      battlePass: bp,
      scopes: {
        season: normScope(raw.scopes && raw.scopes.season),
        lifetime: normScope(raw.scopes && raw.scopes.lifetime)
      }
    };
    return out;
  };

  /** Lo que la interfaz necesita decidir a partir de un Profile.
     Dos ejes distintos:
       · `sync`   = estado del proceso de sincronización (idle | syncing | ok | stale | error).
       · `access` = qué pasa AHORA con el acceso a las estadísticas:
           none (sin cuenta) | syncing | available | private | stale | error | unavailable (vinculada pero sin datos).
     «Sincronizado/ok» nunca se muestra como bueno si el acceso es privado, erróneo o inexistente: se usa `access`. */
  /* Núcleo común del eje «acceso» (Mi carrera, Historial): mismas reglas, una sola definición.
     link = {state}, privacy = {stats}|null, sync = {status,lastUpdated,lastAttempt}, hasData = hay algo que mostrar. */
  NS.deriveAccess = function (link, privacy, sync, hasData, now) {
    now = now || Date.now();
    var st = sync.status;
    var age = sync.lastUpdated ? now - Date.parse(sync.lastUpdated) : null;
    var attemptAge = sync.lastAttempt ? now - Date.parse(sync.lastAttempt) : null;
    if (st === 'ok' && age !== null && age > NS.STALE_AFTER_MS) st = 'stale';
    var linked = link.state !== 'none';
    var isPrivate = linked && !!privacy && privacy.stats === 'private';
    var access = !linked ? 'none'
      : st === 'syncing' ? 'syncing'
      : st === 'error' ? 'error'
      : isPrivate ? 'private'
      : st === 'stale' ? 'stale'
      : hasData ? 'available' : 'unavailable';
    return { link: link.state, linked: linked, isPrivate: isPrivate, sync: st, access: access, ageMs: age, attemptAgeMs: attemptAge,
             hasData: hasData, showStats: linked && !isPrivate && hasData, dim: st === 'stale' || st === 'error' };
  };
  NS.deriveView = function (p, now) {
    return NS.deriveAccess(p.link, p.privacy, p.sync, !!(p.scopes.season || p.scopes.lifetime), now);
  };

  /* ---- Formato (es) ---- */
  var nf;
  try { nf = new Intl.NumberFormat('es-ES', { useGrouping: 'always' }); } catch (e) { nf = new Intl.NumberFormat('es-ES'); } // es-ES no agrupa 4 cifras por defecto: 1.037, no 1037
  NS.fmt = {
    int: function (v) { return v === null || v === undefined ? '—' : nf.format(Math.round(v)); },
    dec: function (v, d) { return v === null || v === undefined ? '—' : v.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d }); },
    pct: function (v) { return v === null || v === undefined ? '—' : v.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %'; },
    time: function (min) {
      if (min === null || min === undefined) return '—';
      var h = Math.floor(min / 60), m = Math.round(min % 60);
      if (m === 60) { h += 1; m = 0; }
      return h > 0 ? nf.format(h) + ' h ' + m + ' min' : m + ' min';
    },
    timeShort: function (min) {   // para tarjetas estrechas: «37 h 52 m»
      if (min === null || min === undefined) return '—';
      var h = Math.floor(min / 60), m = Math.round(min % 60);
      if (m === 60) { h += 1; m = 0; }
      return h > 0 ? nf.format(h) + ' h ' + m + ' m' : m + ' m';
    },
    date: function (iso) {
      if (!iso) return '—';
      try { return new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso)); }
      catch (e) { return new Date(iso).toLocaleString('es'); }
    },
    ago: function (ms) {
      if (ms === null || ms === undefined) return '';
      var s = Math.max(0, Math.round(ms / 1000));
      if (s < 60) return 'hace unos segundos';
      var m = Math.round(s / 60); if (m < 60) return 'hace ' + m + (m === 1 ? ' minuto' : ' minutos');
      var h = Math.round(m / 60); if (h < 48) return 'hace ' + h + (h === 1 ? ' hora' : ' horas');
      var d = Math.round(h / 24); return 'hace ' + d + ' días';
    }
  };
})();

;
/* Adaptador privado OWNER: el iframe nunca recibe el JWT ni llama al VPS. */
(function(){
  'use strict';
  const NS=window.GeoArmyFortnite, script=document.currentScript, channel=script.dataset.channel;
  const ORIGIN='https://geoarmy.tv';
  let lastProfile=null;
  function request(action,body){
    return new Promise((resolve,reject)=>{
      const mc=new MessageChannel();
      let timer;
      function finish(){clearTimeout(timer);mc.port1.close();}
      timer=setTimeout(()=>{finish();reject(new Error('El Tracker no respondió. Inténtalo de nuevo.'));},26000);
      mc.port1.onmessage=e=>{
        finish();
        const data=e.data;
        if(!data||data.ok!==true){
          const error=new Error(data?.message||'Tracker no disponible.');
          if(data?.code==='REFRESH_RATE_LIMITED'){
            error.code=data.code;
            error.retryAfter=data.retryAfter;
          }
          reject(error);return;
        }
        const raw=data.data;
        if(action==='profile'||action==='link'||action==='unlink'||action==='refresh'){
          lastProfile=NS.normalizeProfile(raw);lastProfile.source='gateway';
          if(!lastProfile.scopes.season)lastProfile.battlePass=null;
          lastProfile.refreshWaitSeconds=data.retryAfter;
          lastProfile.refreshDeferred=data.refreshDeferred===true;
          resolve(lastProfile);
        }else resolve(raw);
      };
      mc.port1.onmessageerror=()=>{finish();reject(new Error('Respuesta inválida del Tracker.'));};
      try{window.parent.postMessage({type:'gaf-owner-tracker',channel,action,body},ORIGIN,[mc.port2]);}
      catch(e){finish();reject(new Error('No se pudo conectar al Tracker.'));}
    });
  }
  NS.adapters.gateway={id:'gateway',enabled:true,getProfile:()=>request('profile'),link:epicName=>request('link',{epicName}),unlink:()=>request('unlink'),refresh:()=>request('refresh'),getLeaderboard:()=>request('leaderboard'),getHistory:()=>request('history'),verificationStatus:()=>request('verify-status'),startEpicVerification:()=>request('verify-start')};
  document.addEventListener('click',e=>{
    const a=e.target.closest?.('a[href]');
    if(a&&/^(?:mi-carrera|ranking|historial|espiritus|index)\.html$/.test(a.getAttribute('href')))a.target='_top';
  });
  document.addEventListener('m3f:carrera-updated',()=>{
    const label=document.getElementById('m3fScopeLabel'),season=document.getElementById('m3fTab-season');
    if(lastProfile&&!lastProfile.scopes.season&&season?.getAttribute('aria-selected')==='true'&&label){
      label.textContent='Infinite S1 · Pendiente de sincronización';
    }
    const fine=document.getElementById('m3fFine');
    if(fine)fine.textContent+=' · La vinculación por nombre no prueba propiedad. La verificación Epic, si está disponible, es independiente y temporal. Las lecturas son temporales; el vínculo puede caducar tras 24 h sin actividad o un reinicio.';
  });
})();
;
/* Mundo 03 — Fortnite · «Mi carrera» · controlador de interfaz.
   Solo conoce el contrato de fortnite-model.js y un adaptador (gateway si está activo; si no, el de prueba en TEST).
   Todo el texto de usuario se inserta con textContent (nunca innerHTML): el nombre de cuenta es entrada del usuario. */
(function () {
  'use strict';
  var FN = window.GeoArmyFortnite;
  var $ = function (id) { return document.getElementById(id); };
  var adapter = FN.adapters.gateway && FN.adapters.gateway.enabled ? FN.adapters.gateway : (FN.adapters.mock || null);

  var S = { profile: null, scope: 'season', busy: null, confirmUnlink: false, linkError: '', draft: '', actionError: '', verification: null, verificationAllowed: false, verificationError: '', refreshUntil: 0, refreshDeferred: false };
  var refreshTimer;
  function refreshSeconds() { return Math.max(0, Math.ceil((S.refreshUntil-performance.now())/1000)); }
  function refreshWaitLabel(seconds) { return 'Disponible en ' + seconds + ' s'; }
  function setRefreshWait(seconds,deferred) {
    if (!Number.isSafeInteger(seconds) || seconds < 1) return;
    S.refreshUntil = Math.max(S.refreshUntil, performance.now()+seconds*1000);
    S.refreshDeferred = S.refreshDeferred || deferred;
    if (refreshTimer) return;
    refreshTimer = setInterval(function () {
      var remaining=refreshSeconds(), label=$('m3fRefreshWait');
      if (remaining && label) label.textContent=refreshWaitLabel(remaining);
      if (!remaining) {
        clearInterval(refreshTimer); refreshTimer=null; S.refreshDeferred=false; render();
      }
    },1000);
  }
  try { var sv = localStorage.getItem('m3f:carrera:scope'); if (sv === 'season' || sv === 'lifetime') S.scope = sv; } catch (e) { /* sin almacenamiento */ }

  /* ---------- utilidades DOM ---------- */
  function el(tag, attrs) {
    var n = document.createElement(tag), kids = Array.prototype.slice.call(arguments, 2);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === false || v === null || v === undefined) return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.indexOf('on') === 0) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    (function add(list) {
      list.forEach(function (c) {
        if (Array.isArray(c)) return add(c);
        if (c === null || c === undefined || c === false) return;
        n.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
      });
    })(kids);
    return n;
  }
  function fill(node) { node.textContent = ''; Array.prototype.slice.call(arguments, 1).forEach(function (c) { if (c) node.appendChild(c); }); return node; }

  var ICONS = {
    shield: '<path d="M12 3l7.5 3v5.5c0 4.7-3.1 8.1-7.5 9.5-4.4-1.4-7.5-4.8-7.5-9.5V6z"/>',
    check: '<path d="M8.5 12.2l2.5 2.5 4.8-5"/>',
    help: '<path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5"/><path d="M12 16.6v.2"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    sync: '<path d="M20 11a8 8 0 0 0-14.5-3.5L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14.5 3.5L20 15"/><path d="M20 20v-5h-5"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5"/><path d="M12 17.4v.2"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 8v.2"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/>',
    flask: '<path d="M9.5 3.5h5"/><path d="M10.5 3.5v5.2L5.2 17.6A2 2 0 0 0 7 20.5h10a2 2 0 0 0 1.8-2.9l-5.3-8.9V3.5"/><path d="M8.2 14.5h7.6"/>'
  };
  function icon(name) {
    var s = el('span', { class: 'm3f-ico', 'aria-hidden': 'true' });
    s.innerHTML = '<svg viewBox="0 0 24 24" focusable="false">' + ICONS[name] + '</svg>'; // constantes propias, sin datos de usuario
    return s;
  }
  function announce(msg) { var l = $('m3fLive'); if (l) { l.textContent = ''; setTimeout(function () { l.textContent = msg; }, 30); } }

  /* ---------- vista derivada ---------- */
  function shown() {            // el perfil tal como se pinta: durante una acción, «sincronizando» sin perder datos
    var p = S.profile;
    if (!p) return null;
    if (S.busy === 'refresh' || S.busy === 'link' || S.busy === 'verify' || S.busy === 'load') {
      p = JSON.parse(JSON.stringify(p));
      p.sync.status = 'syncing';
    }
    return p;
  }

  /* ---------- Hero ---------- */
  var VERIF = {
    none: { tone: 'idle', text: 'Sin vincular', ico: 'help' },
    unverified: { tone: 'warn', text: 'Sin verificar', ico: 'help' },
    verified: { tone: 'ok', text: 'Verificada', ico: 'shield' }
  };
  // La vinculación/verificación del origen de prueba son SIMULADAS: se dice siempre que el perfil es sintético.
  function proofState(p) {
    if(p.synthetic||p.link.state==='none')return p.link.state;
    return S.verification?.state==='verified'&&S.verification.epicName===p.link.epicName?'verified':'unverified';
  }
  function verifText(p) { return VERIF[proofState(p)].text + (p.synthetic && p.link.state === 'verified' ? ' (simulada)' : ''); }
  // Estado ACTUAL de acceso a las estadísticas (no confundir con la última sincronización correcta).
  var ACCESS = {
    none: { tone: 'idle', ico: 'link', text: 'Sin datos' },
    syncing: { tone: 'info', ico: 'sync', text: 'Sincronizando…' },
    available: { tone: 'ok', ico: 'check', text: 'Estadísticas disponibles' },
    private: { tone: 'priv', ico: 'lock', text: 'Estadísticas privadas' },
    stale: { tone: 'warn', ico: 'clock', text: 'Datos desactualizados' },
    error: { tone: 'err', ico: 'alert', text: 'Error de API' },
    waiting: { tone: 'info', ico: 'clock', text: 'En espera para actualizar' },
    unavailable: { tone: 'idle', ico: 'info', text: 'Sin datos todavía' }
  };
  function chip(tone, ico, text) { return el('span', { class: 'm3f-chip m3f-tone-' + tone }, icon(ico), el('span', { text: text })); }

  function renderHero(p, v) {
    var name = p.link.epicName;
    $('m3fAvatar').textContent = name ? name.trim().charAt(0).toUpperCase() : '?';
    $('m3fAvatar').classList.toggle('is-empty', !name);
    var acc = $('m3fAccount');
    acc.textContent = name || 'Ninguna cuenta de Epic Games vinculada';
    acc.classList.toggle('is-empty', !name);
    var vf = VERIF[proofState(p)], ac = ACCESS[v.access];
    fill($('m3fChips'),
      p.synthetic ? el('span', { class: 'm3f-chip m3f-tone-test', title: 'Ningún dato de esta página es real' }, icon('flask'), el('span', { text: 'TEST · datos sintéticos' })) : null,
      chip(vf.tone, vf.ico, verifText(p)),
      chip(ac.tone, ac.ico, ac.text));
  }

  /* ---------- Banner de estado (uno solo, el más importante) ----------
     Solo informa. La ÚNICA acción de actualizar vive en la tarjeta «Sincronización» (evita botones duplicados). */
  function renderBanner(p, v) {
    var slot = $('m3fBanner'), b = null;
    var last = p.sync.lastUpdated ? FN.fmt.ago(v.ageMs) + ' (' + FN.fmt.date(p.sync.lastUpdated) + ')' : null;
    var hint = ' Puedes volver a intentarlo desde la tarjeta «Sincronización».';
    if (S.actionError) {
      b = { tone: 'err', ico: 'alert', title: 'No se pudo completar la acción', text: S.actionError };
    } else if (v.access === 'waiting') {
      b = { tone: 'info', ico: 'clock', title: 'Próxima actualización', text: 'Podrás volver a consultar tus estadísticas cuando termine la espera indicada en Sincronización.' };
    } else if (v.access === 'error') {
      b = { tone: 'err', ico: 'alert', title: 'Error de API',
        text: (p.sync.error ? p.sync.error.message + ' ' : '') + (v.hasData ? 'Mostramos los últimos datos guardados; la última sincronización correcta fue ' + last + '.' : 'Todavía no hay ninguna sincronización correcta ni datos que mostrar.') + hint };
    } else if (v.access === 'private') {
      b = { tone: 'priv', ico: 'lock', title: 'Estadísticas privadas',
        text: 'La cuenta ' + p.link.epicName + ' tiene sus estadísticas en privado en Fortnite, así que no podemos mostrarlas ni sincronizarlas. Cuando las hagas visibles en los ajustes de privacidad del juego, vuelve a comprobarlo desde la tarjeta «Sincronización».' };
    } else if (v.access === 'stale') {
      b = { tone: 'warn', ico: 'clock', title: 'Datos desactualizados',
        text: 'La última sincronización correcta fue ' + last + '. Mostramos la última información guardada, que puede no reflejar tus partidas más recientes.' + hint };
    } else if (v.access === 'syncing') {
      b = { tone: 'info', ico: 'sync', title: 'Sincronización en curso', text: v.hasData ? 'Actualizando tus estadísticas; mientras tanto se muestran las últimas guardadas.' : 'Estamos haciendo la primera sincronización de tu cuenta. Puede tardar unos segundos.' };
    } else if (v.access === 'none') {
      b = { tone: 'info', ico: 'link', title: 'Cuenta no vinculada', text: 'Vincula tu cuenta de Epic Games para ver aquí tus estadísticas de Fortnite.' };
    } else if (v.access === 'unavailable') {
      b = { tone: 'info', ico: 'info', title: 'Sin estadísticas todavía', text: 'La cuenta está vinculada, pero aún no hay estadísticas guardadas.' + hint };
    }
    if (!b) return fill(slot);
    fill(slot, el('div', { class: 'm3f-banner m3f-tone-' + b.tone, role: b.tone === 'err' ? 'alert' : null },
      icon(b.ico),
      el('div', { class: 'm3f-banner-body' }, el('strong', { text: b.title }), el('span', { text: b.text }))));
  }

  /* ---------- Panel de cuenta (vincular / desvincular / verificar) ---------- */
  function renderLink(p, v) {
    var box = $('m3fLink'), busy = !!S.busy;
    var head = el('div', { class: 'm3f-card-head' }, el('h2', { class: 'm3f-card-title' }, 'Cuenta de Epic Games'),
      p.synthetic ? el('span', { class: 'm3f-chip m3f-chip-sm m3f-tone-test' }, icon('flask'), el('span', { text: 'Simulación' })) : null);
    var simNote = p.synthetic ? el('p', { class: 'm3f-simnote', text: 'Vincular y verificar son simulaciones de prueba: no se contacta con Epic Games ni se comprueba ninguna cuenta real.' }) : null;
    if (!v.linked) {
      var input = el('input', { id: 'm3fEpicName', class: 'm3f-input', type: 'text', maxlength: '32', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
        placeholder: 'Tu nombre en Epic Games', 'aria-describedby': 'm3fLinkHelp', 'aria-invalid': S.linkError ? 'true' : null, disabled: busy });
      input.value = S.draft;
      input.addEventListener('input', function () { S.draft = input.value; });
      var form = el('form', { class: 'm3f-form', novalidate: true, onsubmit: function (e) { e.preventDefault(); doLink(input.value); } },
        el('label', { class: 'm3f-label', for: 'm3fEpicName' }, 'Nombre visible'),
        input,
        el('p', { id: 'm3fLinkHelp', class: 'm3f-help' + (S.linkError ? ' is-error' : ''), text: S.linkError || 'Escribe tu nombre de Fortnite (3–32 caracteres). La consulta es informativa; no verifica la propiedad de la cuenta.' }),
        el('button', { type: 'submit', class: 'm3f-btn m3f-btn-primary', disabled: busy }, S.busy === 'link' ? 'Vinculando…' : (p.synthetic ? 'Vincular (simulado)' : 'Vincular cuenta')));
      return fill(box, head, simNote, form);
    }
    var vf = VERIF[proofState(p)];
    var row = el('div', { class: 'm3f-linked' },
      el('div', { class: 'm3f-avatar m3f-avatar-sm', 'aria-hidden': 'true', text: p.link.epicName.trim().charAt(0).toUpperCase() }),
      el('div', { class: 'm3f-linked-text' }, el('strong', { class: 'm3f-linked-name', text: p.link.epicName }), chip(vf.tone, vf.ico, verifText(p))));
    var note = el('p', { class: 'm3f-help', text: p.synthetic
      ? (p.link.state === 'verified' ? 'Verificación simulada: no se ha comprobado nada con Epic Games.' : 'Vinculación simulada. La verificación también lo será.')
      : (proofState(p) === 'verified' ? 'Propiedad de cuenta Epic comprobada para esta sesión (máximo 24 h). No habilita el ranking.' : 'Aún no hemos confirmado que esta cuenta sea tuya.') });
    var actions = el('div', { class: 'm3f-actions' });
    if(!p.synthetic && S.verificationAllowed && S.verification && S.verification.state==='unverified')
      actions.appendChild(el('button',{type:'button',id:'m3fEpicVerify',class:'m3f-btn m3f-btn-primary',disabled:busy,onclick:doVerify},S.busy==='verify'?'Abriendo Epic…':'Verificar con Epic Games'));
    if(S.verificationAllowed && S.verification && S.verification.state==='link_required')
      actions.appendChild(el('p',{class:'m3f-help',text:'Epic necesita que el Tracker resuelva tu cuenta antes de verificarla.'}));
    if(S.verificationError)actions.appendChild(el('p',{class:'m3f-help is-error',role:'status',text:S.verificationError}));
    if (!S.confirmUnlink) {
      actions.appendChild(el('button', { type: 'button', class: 'm3f-btn m3f-btn-ghost', disabled: busy, onclick: function () { S.confirmUnlink = true; render(); var b = $('m3fUnlinkNo'); if (b) b.focus(); } }, p.synthetic ? 'Desvincular (simulado)' : 'Desvincular'));
      return fill(box, head, simNote, row, note, actions);
    }
    var confirm = el('div', { class: 'm3f-confirm', role: 'alertdialog', 'aria-labelledby': 'm3fUnlinkQ' },
      el('p', { id: 'm3fUnlinkQ', text: '¿Desvincular ' + p.link.epicName + '? Dejarás de ver tus estadísticas hasta que vincules una cuenta.' }),
      el('div', { class: 'm3f-actions' },
        el('button', { type: 'button', id: 'm3fUnlinkNo', class: 'm3f-btn m3f-btn-ghost', onclick: function () { S.confirmUnlink = false; render(); } }, 'Cancelar'),
        el('button', { type: 'button', class: 'm3f-btn m3f-btn-danger', disabled: busy, onclick: doUnlink }, S.busy === 'unlink' ? 'Desvinculando…' : 'Sí, desvincular')));
    return fill(box, head, simNote, row, note, confirm);
  }

  /* ---------- Sincronización: acceso ACTUAL ≠ última sincronización CORRECTA ---------- */
  function renderSync(p, v) {
    var ac = ACCESS[v.access], busy = !!S.busy, remaining = refreshSeconds();
    var origin = p.source === 'mock' ? 'Datos de prueba (TEST)' : p.source === 'gateway' ? 'Gateway del Fortnite Tracker' : p.source;
    var ok = p.sync.lastUpdated
      ? [FN.fmt.date(p.sync.lastUpdated), el('span', { class: 'm3f-dim', text: ' · ' + FN.fmt.ago(v.ageMs) })]
      : el('span', { class: 'm3f-dim', text: v.linked ? 'Ninguna todavía' : '—' });
    // El último intento solo se muestra si aporta algo distinto de la última correcta.
    var showAttempt = v.linked && p.sync.lastAttempt && p.sync.lastAttempt !== p.sync.lastUpdated && v.access !== 'syncing';
    var attemptResult = v.access === 'waiting' ? 'en espera' : v.access === 'error' ? 'falló' : v.access === 'private' ? 'sin acceso: estadísticas privadas' : 'correcto';
    var label = v.access === 'error' ? 'Reintentar' : v.access === 'private' ? 'Volver a comprobar' : 'Actualizar ahora';
    fill($('m3fSync'),
      el('h2', { class: 'm3f-card-title' }, 'Sincronización'),
      el('dl', { class: 'm3f-dl' },
        el('div', {}, el('dt', { text: 'Estado de acceso' }), el('dd', {}, chip(ac.tone, ac.ico, ac.text))),
        el('div', {}, el('dt', { text: 'Última sincronización correcta' }), el('dd', {}, ok)),
        showAttempt ? el('div', {}, el('dt', { text: 'Último intento' }), el('dd', {}, FN.fmt.date(p.sync.lastAttempt), el('span', { class: 'm3f-dim', text: ' · ' + attemptResult }))) : null,
        el('div', {}, el('dt', { text: 'Origen' }), el('dd', { text: origin }))),
      el('button', { type: 'button', id: 'm3fRefresh', class: 'm3f-btn m3f-btn-ghost m3f-btn-block', disabled: !v.linked || busy || remaining > 0, onclick: doRefresh },
        icon('sync'), remaining && v.linked ? el('span',{id:'m3fRefreshWait',text:refreshWaitLabel(remaining)}) :
          el('span', { text: S.busy === 'refresh' ? 'Actualizando…' : label })));
  }

  /* ---------- Selector temporada / histórico ---------- */
  var TABS = [{ key: 'season', label: 'Temporada actual' }, { key: 'lifetime', label: 'Histórico' }];
  function renderTabs() {
    var tabs = $('m3fTabs');
    fill(tabs);
    TABS.forEach(function (t, i) {
      var on = S.scope === t.key;
      var b = el('button', { type: 'button', role: 'tab', id: 'm3fTab-' + t.key, class: 'm3f-tab' + (on ? ' is-on' : ''), 'aria-selected': on ? 'true' : 'false',
        'aria-controls': 'm3fKpis', tabindex: on ? '0' : '-1', onclick: function () { setScope(t.key, false); },
        onkeydown: function (e) {
          var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : -1;
          if (j < 0) return; e.preventDefault(); setScope(TABS[(j + TABS.length) % TABS.length].key, true);
        } }, t.label);
      tabs.appendChild(b);
    });
  }
  function setScope(k, focus) {
    S.scope = k;
    try { localStorage.setItem('m3f:carrera:scope', k); } catch (e) { /* sin almacenamiento */ }
    render();
    if (focus) { var b = $('m3fTab-' + k); if (b) b.focus(); }
    announce('Mostrando ' + (k === 'season' ? 'la temporada actual' : 'el histórico'));
  }

  /* ---------- KPIs y modalidades ---------- */
  function kpi(label, value, sub, extra, cls) {
    return el('div', { class: 'm3f-kpi' + (cls ? ' ' + cls : '') + (value === '—' ? ' is-empty' : '') },
      el('span', { class: 'm3f-kpi-label', text: label }),
      el('strong', { class: 'm3f-kpi-value', text: value }),
      sub ? el('span', { class: 'm3f-kpi-sub', text: sub }) : null, extra);
  }
  function renderStats(p, v) {
    var sc = v.showStats ? p.scopes[S.scope] : null, o = sc && sc.overall ? sc.overall : {}, f = FN.fmt;
    var syncing = v.access === 'syncing' && !v.hasData;
    var tabs = $('m3fTabs'); tabs.classList.toggle('is-off', !v.showStats);
    $('m3fScopeLabel').textContent = sc ? sc.label : '';
    var main = document.querySelector('.m3f-main'); main.classList.toggle('is-dim', v.dim && v.showStats); main.classList.toggle('is-loading', syncing);

    var bp = v.showStats && p.battlePass ? p.battlePass : null;
    var bar = bp && bp.progress !== null ? el('span', { class: 'm3f-bar', role: 'img', 'aria-label': 'Progreso del nivel: ' + Math.round(bp.progress) + ' %' }, el('i', { style: 'width:' + bp.progress + '%' })) : null;
    fill($('m3fKpis'),
      kpi('Pase de Batalla', bp ? 'Nivel ' + f.int(bp.level) : '—', bp ? (bp.progress !== null ? Math.round(bp.progress) + ' % del nivel · temporada actual' : 'Temporada actual') : '', bar, 'm3f-kpi-bp'),
      kpi('Victorias', f.int(o.wins)), kpi('Eliminaciones', f.int(o.kills)), kpi('Partidas jugadas', f.int(o.matches)),
      kpi('Muertes', f.int(o.deaths)), kpi('K/D', f.dec(o.kd, 2), null, null, 'm3f-kpi-accent'), kpi('% de victorias', f.pct(o.winRate)),
      kpi('Tiempo jugado', f.time(o.minutesPlayed), null, null, 'm3f-kpi-time'));

    var modes = $('m3fModes');
    if (!v.showStats) {
      var msg = !v.linked ? ['Sin cuenta vinculada', 'Cuando vincules tu cuenta verás aquí tus estadísticas por modalidad.']
        : v.isPrivate ? ['Estadísticas privadas', 'No podemos leer las estadísticas de esta cuenta mientras estén en privado.']
        : syncing ? ['Sincronizando…', 'Tus estadísticas aparecerán en cuanto termine la primera sincronización.']
        : ['Sin datos todavía', 'Aún no hay estadísticas guardadas para esta cuenta.'];
      return fill(modes, el('div', { class: 'm3f-empty' }, icon(!v.linked ? 'link' : v.isPrivate ? 'lock' : syncing ? 'sync' : 'info'), el('strong', { text: msg[0] }), el('span', { text: msg[1] })));
    }
    if (!sc) return fill(modes, el('div', { class: 'm3f-empty' }, icon('info'), el('strong', { text: 'Sin datos para este periodo' }), el('span', { text: 'El origen no devolvió estadísticas de ' + (S.scope === 'season' ? 'la temporada actual' : 'el histórico') + '.' })));
    var cards = [], missing = [];
    FN.MODES.forEach(function (m) {
      var s = sc.modes[m.key];
      if (!s) { missing.push(m.label); return; }
      cards.push(el('article', { class: 'm3f-mode' },
        el('header', { class: 'm3f-mode-head' }, el('h3', { text: m.label }), el('span', { text: f.int(s.matches) + ' partidas' })),
        el('dl', { class: 'm3f-mode-grid' },
          [['Victorias', f.int(s.wins)], ['Elim.', f.int(s.kills)], ['Muertes', f.int(s.deaths)], ['K/D', f.dec(s.kd, 2)], ['% vict.', f.pct(s.winRate)], ['Tiempo', f.timeShort(s.minutesPlayed)]]
            .map(function (r) { return el('div', {}, el('dt', { text: r[0] }), el('dd', { text: r[1] })); }))));
    });
    fill(modes, el('h2', { class: 'm3f-sec-title', text: 'Por modalidad' }), el('div', { class: 'm3f-modes' }, cards),
      missing.length ? el('p', { class: 'm3f-dim m3f-missing', text: 'Sin datos en este periodo: ' + missing.join(', ') + '.' }) : null);
  }

  function render() {
    var p = shown();
    if (!p) {
      fill($('m3fBanner'), el('div', { class: 'm3f-banner m3f-tone-' + (S.actionError ? 'err' : 'info') },
        icon(S.actionError ? 'alert' : 'sync'), el('div', { class: 'm3f-banner-body' }, el('strong', { text: S.actionError ? 'Servicio no disponible' : 'Cargando' }), el('span', { text: S.actionError || 'Obteniendo tu información…' })),
        S.actionError ? el('button', { type: 'button', class: 'm3f-btn m3f-btn-ghost', onclick: load }, 'Reintentar') : null));
      return;
    }
    var v = FN.deriveView(p);
    if (v.linked && S.refreshDeferred && refreshSeconds() && !S.busy) v.access='waiting';
    renderHero(p, v); renderBanner(p, v); renderLink(p, v); renderSync(p, v); renderTabs(); renderStats(p, v);
    $('m3fFine').textContent = (p.synthetic ? 'Todos los datos de esta página son sintéticos (TEST) y no corresponden a ninguna cuenta real. ' : '')
      + 'Solo se muestran las estadísticas que proporciona la API de Fortnite.';
    document.dispatchEvent(new CustomEvent('m3f:carrera-updated'));
  }

  /* ---------- acciones ---------- */
  function run(kind, fn, okMsg) {
    if (S.busy) return;
    if (!adapter) { S.actionError = 'No hay ningún origen de datos configurado.'; return render(); }
    S.busy = kind; S.actionError = '';
    if(kind!=='refresh'){S.verification=null;S.verificationError='';}
    render();
    fn().then(async function(p){
      if((!S.profile||kind==='link'||!(S.profile.scopes.season||S.profile.scopes.lifetime))&&!p.scopes.season&&p.scopes.lifetime)S.scope='lifetime';
      if(kind==='refresh'&&!p.refreshDeferred)S.refreshDeferred=false;
      setRefreshWait(p.refreshWaitSeconds,p.refreshDeferred);
      S.profile=p;S.confirmUnlink=false;S.linkError='';render();
      if(kind!=='refresh'&&!p.synthetic&&typeof adapter.verificationStatus==='function'){
        try{var v=await adapter.verificationStatus();S.verificationAllowed=v.allowed===true;S.verification=S.verificationAllowed?v.verification:null;}
        catch(e){S.verificationError=(e&&e.message)||'No se pudo consultar la verificación.';}
      }
      S.busy=null;render();if(okMsg)announce(okMsg(p));
    })
      .catch(function (e) {
        S.busy = null;
        if(e?.code==='REFRESH_RATE_LIMITED'){
          setRefreshWait(e.retryAfter||60,true);
          render();announce('La actualización estará disponible cuando termine la espera.');
          return;
        }
        S.actionError = (e && e.message) || 'Error desconocido.'; render(); announce(S.actionError);
      });
  }
  function load() { S.actionError = ''; run('load', function () { return adapter.getProfile(); }); }
  function doRefresh() { if(refreshSeconds())return; run('refresh', function () { return adapter.refresh(); }, function (p) { return 'Estado: ' + ACCESS[FN.deriveView(p).access].text; }); }
  function doVerify(){
    if(S.busy||!S.verificationAllowed||S.verification?.state!=='unverified')return;
    S.busy='verify';S.verificationError='';render();
    adapter.startEpicVerification().then(function(r){if(!r||r.started!==true)throw Error('Verificación no disponible.');announce('Abriendo Epic Games…');})
      .catch(function(e){S.busy=null;S.verificationError=e?.message||'No se pudo abrir Epic.';render();announce(S.verificationError);});
  }
  function doUnlink() { run('unlink', function () { return adapter.unlink(); }, function () { return 'Cuenta desvinculada'; }); }
  function doLink(raw) {
    var name = String(raw || '').replace(/\s+/g, ' ').trim();
    S.draft = name;
    if (name.length < 3 || name.length > 32) { S.linkError = 'El nombre debe tener entre 3 y 32 caracteres.'; render(); var i = $('m3fEpicName'); if (i) i.focus(); return; }
    if (/[<>"'`\\]/.test(name)) { S.linkError = 'El nombre contiene caracteres no permitidos.'; render(); var j = $('m3fEpicName'); if (j) j.focus(); return; }
    S.linkError = '';
    run('link', function () { return adapter.link(name); }, function () { return 'Cuenta ' + name + ' vinculada'; });
  }

  window.GeoArmyCarrera = { reload: load, render: render };
  render();
  load();
})();


/* INFINITE / Graphite Color — presentación OWNER exclusiva de Mi carrera. 2026-12-05 */
(function graphite(){
  'use strict';
  const root=document.querySelector('.m3f-seccion--carrera'), main=document.querySelector('.m3f-carrera'), $=id=>document.getElementById(id);
  if(!root||!main||!$('m3fKpis')||!$('m3fModes')||document.body.classList.contains('gaf-graphite'))return;
  const N=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
  const icons={globe:'M3 12h18 M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 3c5 5 5 13 0 18-5-5-5-13 0-18',chart:'M4 19V5 M4 19h16 M8 15l4-5 4 3 4-7',trophy:'M8 3h8v6a4 4 0 0 1-8 0V3 M8 5H4v2a4 4 0 0 0 4 4 M16 5h4v2a4 4 0 0 1-4 4 M12 13v5 M7 21h10 M9 18h6',history:'M3 12a9 9 0 1 1 3 7 M3 5v7h7 M12 7v5l4 2',spark:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',target:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8',swords:'M4 3l5 1 11 12-4 4L4 9z M14 10l6-6V3l-5 1-4 5 M3 21l5-5 M3 14l7 7',layers:'M12 3l9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5',lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3',back:'M19 12H5 M12 5l-7 7 7 7',crosshair:'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16 M12 2v6 M12 16v6 M2 12h6 M16 12h6',game:'M3 7h18v12H3z M7 11v4 M5 13h4 M16 12h.1 M19 15h.1',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 6v6l4 2',percent:'M5 19 19 5 M7 4a3 3 0 1 0 0 6 3 3 0 1 0 0-6 M17 14a3 3 0 1 0 0 6 3 3 0 1 0 0-6',user:'M12 4a3 3 0 1 0 0 6 3 3 0 1 0 0-6 M5 21v-2a7 7 0 0 1 14 0v2',settings:'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M5.6 18.4l2.1-2.1 M16.3 7.7l2.1-2.1 M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8',menu:'M4 6h16 M4 12h16 M4 18h16'};
  function ico(key){const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('class','gaf-icon');p.setAttribute('d',icons[key]||icons.chart);s.append(p);return s;}
  const items=[['Escenario','globe','index.html','#a9c4e2'],['Mi carrera','chart','mi-carrera.html','#83c9ff'],['Ranking','trophy','ranking.html','#f7ce68'],['Historial','history','historial.html','#b9a4ff'],['Espíritus','spark','espiritus.html','#57e0ce'],['Misiones','target',null,'#86efac'],['Competencias','swords',null,'#ff9c91'],['Colecciones','layers',null,'#ffb58d']];
  function navitem(item,short){const [label,key,url,color]=item,a=N(url?'a':'span','gaf-navitem'+(label==='Mi carrera'?' gaf-selected':''));a.style.setProperty('--item',color);if(url){a.href='https://geoarmy.tv/mundo-03/'+url;a.target='_top';if(label==='Mi carrera')a.setAttribute('aria-current','page');}else{a.setAttribute('aria-disabled','true');a.title='Próximamente';}a.append(ico(key),N('span','',short||label));if(!url)a.append(ico('lock'));return a;}
  const style=N('style');style.id='gaf-graphite-css';style.textContent=`
body.gaf-graphite{color-scheme:dark;margin:0;background:#0b111b;color:#f1f4f8;font:14px/1.45 Inter,system-ui,sans-serif;overflow-x:hidden}
.gaf-graphite *{box-sizing:border-box}
.gaf-graphite .m3f-world{--bg:#0b111b;--nav:#101725;--surface:#172233;--line:#2c3b50;--text:#f1f4f8;--muted:#aab8cd;position:relative;overflow:visible;min-height:100vh;height:auto;display:block;background:var(--bg);padding-left:216px}
.gaf-graphite .v3-stars{display:none}
.gaf-graphite .gaf-icon{width:19px;height:19px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.gaf-graphite .gaf-nav{position:fixed;inset:0 auto 0 0;width:216px;z-index:20;display:flex;flex-direction:column;gap:22px;padding:23px 14px;background:#101725;border-right:1px solid #2c3b50;overflow:auto}
.gaf-graphite .gaf-brand{display:flex;align-items:center;gap:10px;padding:0 8px;color:#f1f4f8;text-decoration:none}
.gaf-graphite .gaf-brand img{width:38px;height:38px;object-fit:contain}
.gaf-graphite .gaf-brand strong,.gaf-graphite .gaf-brand small{display:block;line-height:1.3}
.gaf-graphite .gaf-brand small{font-size:10px;letter-spacing:.06em;color:#9fb4ca;margin-top:3px}
.gaf-graphite .gaf-navlabel{padding:0 10px 8px;font-size:10px;color:#9baac0;letter-spacing:.12em;font-weight:700}
.gaf-graphite .gaf-navitem{display:flex;align-items:center;gap:10px;padding:11px 10px;margin:2px 0;border-radius:7px;min-height:42px;text-decoration:none;color:#b9c7d8;font-size:13px;font-weight:600;white-space:nowrap}
.gaf-graphite .gaf-navitem svg{color:var(--item,#8ca9c4)}
.gaf-graphite .gaf-navitem[aria-disabled=true]{color:#8997ab;cursor:default}
.gaf-graphite .gaf-navitem[aria-disabled=true] svg:last-child{width:13px;height:13px;margin-left:auto}
.gaf-graphite .gaf-navitem.gaf-selected{background:#203a52;color:#a0dfff;box-shadow:inset 3px 0 #38bdf8}
.gaf-graphite a.gaf-navitem:hover{background:#1b293a;color:#fff}
.gaf-graphite .gaf-navfoot{margin-top:auto;border-top:1px solid #2c3b50;padding-top:10px}
.gaf-graphite .gaf-mobile{display:none}
.gaf-graphite .m3f-world .v3-nav{position:relative;inset:auto;transform:none;width:100%;height:auto;min-height:58px;background:#101725;border:0;border-bottom:1px solid #2c3b50;box-shadow:none;backdrop-filter:none;z-index:5}
.gaf-graphite .v3-nav-inner{max-width:none;min-height:58px;padding:8px 24px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.gaf-graphite .v3-logo{color:#f1f4f8;font:700 14px Inter,system-ui,sans-serif;text-decoration:none}
.gaf-graphite .v3-logo-mark img{height:30px;width:30px;object-fit:contain}
.gaf-graphite .v3-wordmark{font:700 13px Inter,system-ui,sans-serif;letter-spacing:.06em}
.gaf-graphite .v3-auth{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.gaf-graphite .v3-join-btn{background:#182333;border:1px solid #33445a;border-radius:6px;padding:7px 9px;min-height:34px;color:#cedbec!important;box-shadow:none;font:600 11px Inter,system-ui,sans-serif;text-decoration:none;white-space:nowrap}
.gaf-graphite .m3f-carrera{--c:#38bdf8;--c-rgb:56,189,248;--panel:#172233;--line:#2c3b50;--txt:#f1f4f8;--dim:#aab8cd;display:block;position:relative;width:100%;max-width:1480px;margin:0 auto;padding:24px 28px 32px;min-width:0}
.gaf-graphite .m3f-toprow{gap:6px;margin-bottom:12px}
.gaf-graphite .m3f-back{background:none;border:0;box-shadow:none;backdrop-filter:none;padding:0;color:#aab8cd;min-height:30px;font:600 12px Inter,system-ui,sans-serif}
.gaf-graphite .gaf-pagehead{margin:0 0 18px}
.gaf-graphite .m3f-eyebrow{font:700 11px Inter,system-ui,sans-serif;color:#83c9ff;letter-spacing:.12em;margin:0 0 5px}
.gaf-graphite .m3f-hero-title{font:750 31px/1.15 Inter,system-ui,sans-serif;letter-spacing:-.045em;color:#f1f4f8;margin:0}
.gaf-graphite .gaf-sub{font-size:13px;color:#aab8cd;margin:5px 0 0}
.gaf-graphite .m3f-hero{position:relative;background:radial-gradient(ellipse at 100% 0%,#263e59 0%,transparent 57%),#182638;border:1px solid #36516d;border-radius:11px;padding:20px;box-shadow:none;margin:0;gap:14px;min-height:104px;overflow:hidden}
.gaf-graphite .m3f-hero::before{content:'';position:absolute;inset:0 auto 0 0;width:3px;background:#38bdf8}
.gaf-graphite .m3f-hero-id{gap:14px;flex:1 1 250px}
.gaf-graphite .m3f-avatar{width:62px;height:62px;border-radius:12px;border:1px solid #426784;background:#243e57;color:#a3dfff;box-shadow:none;font:750 28px Inter,system-ui,sans-serif}
.gaf-graphite .m3f-avatar-sm{width:38px;height:38px;font-size:17px;border-radius:8px}
.gaf-graphite .m3f-account{font:730 22px/1.25 Inter,system-ui,sans-serif;letter-spacing:-.03em;color:#f1f4f8;margin:0;overflow-wrap:anywhere}
.gaf-graphite .m3f-account.is-empty{font-size:16px;color:#d0daea}
.gaf-graphite .m3f-chips{justify-content:flex-start;gap:5px;margin-top:7px;flex-wrap:wrap}
.gaf-graphite .m3f-chip{font:600 11px/1.3 Inter,system-ui,sans-serif;letter-spacing:0;border-radius:5px;border-color:rgba(var(--t-rgb),.25);padding:4px 6px;white-space:normal;max-width:100%}
.gaf-graphite .gaf-profileactions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.gaf-graphite .m3f-btn{min-height:42px;font:600 13px Inter,system-ui,sans-serif;letter-spacing:0;border-radius:7px;padding:9px 12px;box-shadow:none;max-width:100%}
.gaf-graphite .m3f-btn-primary,.gaf-graphite .gaf-profileactions #m3fRefresh{background:#38bdf8;color:#08151e;border-color:#38bdf8;box-shadow:none}
.gaf-graphite .m3f-btn-primary:hover:not([disabled]){box-shadow:none;transform:none;background:#7bd7ff}
.gaf-graphite .m3f-btn-ghost{background:#202e40;border-color:#3a4d63;color:#edf5ff}
.gaf-graphite .gaf-profileactions #m3fRefresh{width:auto}
.gaf-graphite .m3f-banner{background:#162334;border-radius:8px;border-color:rgba(var(--t-rgb),.3);border-left:3px solid var(--t);margin-top:12px;padding:11px 13px;box-shadow:none}
.gaf-graphite .m3f-banner-body{font-size:13px}
.gaf-graphite .m3f-layout{display:block;margin-top:22px;width:100%}
.gaf-graphite .m3f-main{display:grid;grid-template-columns:minmax(0,1fr) 284px;gap:16px;align-items:start;min-width:0}
.gaf-graphite .m3f-toolbar,.gaf-graphite .m3f-kpis,.gaf-graphite .m3f-fineprint{grid-column:1/-1}
.gaf-graphite .m3f-toolbar{margin:0;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
.gaf-graphite .gaf-sectionheading{font:650 17px Inter,system-ui,sans-serif;color:#f1f4f8;margin:0}
.gaf-graphite .m3f-tabs{padding:3px;border-radius:7px;background:#101725;border-color:#2c3b50;gap:3px;width:auto}
.gaf-graphite .m3f-tab{font:600 12px Inter,system-ui,sans-serif;min-height:36px;padding:0 12px;border-radius:5px}
.gaf-graphite .m3f-tab.is-on{background:#233d56;color:#a4e2ff;box-shadow:none}
.gaf-graphite .m3f-scope-label{font-size:12px;min-width:0;overflow-wrap:anywhere;margin:4px 0 0}
.gaf-graphite .m3f-kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin:0}
.gaf-graphite .m3f-kpi{background:#172233;border:1px solid #2c3b50;border-top:2px solid var(--metric,#83c9ff);border-radius:9px;box-shadow:none;padding:13px 12px;gap:7px;min-width:0;grid-column:auto}
.gaf-graphite .m3f-kpi::before{display:none}
.gaf-graphite .m3f-kpi-label{display:flex;align-items:center;gap:6px;min-width:0;font:600 12px/1.25 Inter,system-ui,sans-serif;color:#c5d0df;letter-spacing:0;text-transform:none;overflow-wrap:anywhere}
.gaf-graphite .m3f-kpi-label .gaf-icon{width:23px;height:23px;padding:4px;border-radius:6px;background:color-mix(in srgb,var(--metric) 13%,#172233);color:var(--metric)}
.gaf-graphite .m3f-kpi-value{font:730 clamp(20px,2.05vw,31px)/1.2 Inter,system-ui,sans-serif;letter-spacing:-.045em;color:var(--metric,#f1f4f8);font-variant-numeric:tabular-nums;text-shadow:none;overflow-wrap:anywhere}
.gaf-graphite .m3f-kpi.is-empty .m3f-kpi-value{color:#a2afbf}
.gaf-graphite .m3f-kpi-sub{font-size:11px;color:#aab8cd}
.gaf-graphite .m3f-main.is-loading .m3f-kpi-value{animation:none;background:none;color:#a2afbf}
.gaf-graphite #m3fModes{grid-column:1;min-width:0;background:#172233;border:1px solid #2c3b50;border-radius:10px;overflow:hidden}
.gaf-graphite .m3f-sec-title{font:650 17px Inter,system-ui,sans-serif;letter-spacing:0;text-transform:none;margin:0;padding:16px 17px;color:#f1f4f8}
.gaf-graphite .gaf-tablewrap{overflow-x:auto;max-width:100%;overscroll-behavior-inline:contain}
.gaf-graphite .gaf-table{width:100%;border-collapse:collapse;text-align:right;white-space:nowrap;font:600 12px Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums}
.gaf-graphite .gaf-table th,.gaf-graphite .gaf-table td{padding:12px 10px;border-bottom:1px solid #2b3849;color:#cbd6e5}
.gaf-graphite .gaf-table thead th{background:#111b29;font-size:10px;font-weight:700;text-transform:uppercase}
.gaf-graphite .gaf-table tbody tr:nth-child(even){background:#1b283a}
.gaf-graphite .gaf-table th:first-child,.gaf-graphite .gaf-table td:first-child{text-align:left;padding-left:16px}
.gaf-graphite .gaf-table tr>*:nth-child(2){color:#f7ce68}.gaf-graphite .gaf-table tr>*:nth-child(3){color:#b9a4ff}.gaf-graphite .gaf-table tr>*:nth-child(4){color:#57e0ce}.gaf-graphite .gaf-table tr>*:nth-child(5){color:#ff9c91}.gaf-graphite .gaf-table tr>*:nth-child(6){color:#83c9ff}
.gaf-graphite .gaf-mode-name{display:flex;align-items:center;gap:7px;color:#edf4ff}
.gaf-graphite .gaf-mode-name svg{width:15px;height:15px;color:var(--mode,#83c9ff)}
.gaf-graphite .m3f-missing{padding:12px 16px;margin:0;font-size:12px}
.gaf-graphite .gaf-breakdown{border-top:1px solid #2c3b50;padding:16px}
.gaf-graphite .gaf-breakdown h3{font:650 13px Inter,system-ui,sans-serif;margin:0 0 12px}
.gaf-graphite .gaf-modebar{display:grid;grid-template-columns:minmax(64px,100px) minmax(0,1fr) 48px;gap:9px;align-items:center;font-size:12px;margin:10px 0}
.gaf-graphite .gaf-modebar strong{color:var(--mode);text-align:right;font-variant-numeric:tabular-nums}
.gaf-graphite .gaf-track{height:7px;background:#2a394c;border-radius:3px;overflow:hidden}
.gaf-graphite .gaf-track i{height:100%;display:block;background:var(--mode);border-radius:3px}
.gaf-graphite .m3f-side{grid-column:2;grid-row:3;display:flex;gap:12px;min-width:0;flex-direction:column}
.gaf-graphite .m3f-card{background:#172233;border:1px solid #2c3b50;border-radius:10px;box-shadow:none;padding:15px;min-width:0}
.gaf-graphite .m3f-card-title{font:650 15px Inter,system-ui,sans-serif;letter-spacing:0;text-transform:none;color:#f1f4f8;margin:0 0 12px}
.gaf-graphite .m3f-dl{gap:9px;margin:0}
.gaf-graphite .m3f-dl dt{font:500 11px Inter,system-ui,sans-serif;letter-spacing:0;text-transform:none}
.gaf-graphite .m3f-dl dd{font-size:12px;overflow-wrap:anywhere}
.gaf-graphite .m3f-input{min-width:0;width:100%;background:#101725;border-color:#40516a;border-radius:7px}
.gaf-graphite .gaf-secondary{display:grid;gap:8px}
.gaf-graphite .gaf-secondary .m3f-kpi{padding:12px}
.gaf-graphite .gaf-secondary .m3f-kpi-value{font-size:22px}
.gaf-graphite .m3f-empty{margin:0;border:0;border-radius:0;background:none;padding:32px 15px}
.gaf-graphite .m3f-fineprint{margin:0;color:#a2afbf;font-size:11px}
.gaf-graphite :is(a,button,summary,[tabindex]):focus-visible{outline:2px solid #a5e2ff;outline-offset:2px}
@media(max-width:1360px){.gaf-graphite .m3f-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}.gaf-graphite .m3f-main{grid-template-columns:minmax(0,1fr)}.gaf-graphite .m3f-side{grid-column:1;grid-row:auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:1000px){.gaf-graphite .m3f-side{grid-template-columns:repeat(2,minmax(0,1fr))}.gaf-graphite .gaf-secondary{grid-column:1/-1;grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:760px){.gaf-graphite .m3f-world{padding-left:0}.gaf-graphite .gaf-nav{display:none}.gaf-graphite .v3-nav-inner{padding:8px 14px}.gaf-graphite .v3-auth{gap:4px}.gaf-graphite .v3-join-btn{font-size:10px;padding:6px}.gaf-graphite .m3f-carrera{padding:16px 14px 92px}.gaf-graphite .m3f-hero-title{font-size:29px}.gaf-graphite .m3f-hero{padding:14px 12px}.gaf-graphite .m3f-avatar{width:50px;height:50px;font-size:22px}.gaf-graphite .m3f-account{font-size:19px}.gaf-graphite .gaf-profileactions{width:100%}.gaf-graphite .gaf-profileactions>*{flex:1;white-space:normal}.gaf-graphite .m3f-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.gaf-graphite .m3f-kpi{padding:11px 10px}.gaf-graphite .m3f-kpi-value{font-size:27px}.gaf-graphite .m3f-main{gap:12px}.gaf-graphite .m3f-side{display:flex;flex-direction:column}.gaf-graphite .gaf-secondary{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.gaf-graphite .gaf-mobile{display:flex;align-items:stretch;justify-content:space-around;position:fixed;inset:auto 0 0;z-index:30;background:#101725;border-top:1px solid #2c3b50;padding:5px 2px max(5px,env(safe-area-inset-bottom));gap:1px}.gaf-graphite .gaf-mobile>.gaf-navitem,.gaf-graphite .gaf-mobile summary{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:0;flex:1;font-size:10px;min-height:46px;margin:0;padding:4px 2px;box-shadow:none}.gaf-graphite .gaf-mobile details{flex:1;min-width:0;position:static}.gaf-graphite .gaf-mobile summary{cursor:pointer;color:#b9c7d8;list-style:none}.gaf-graphite .gaf-mobile summary::-webkit-details-marker{display:none}.gaf-graphite .gaf-morelist{position:absolute;bottom:100%;right:6px;min-width:190px;background:#172233;border:1px solid #3a4b63;border-radius:9px;padding:6px;box-shadow:0 10px 30px #0006}.gaf-graphite .gaf-table th,.gaf-graphite .gaf-table td{padding:11px 9px}.gaf-graphite .gaf-table th:first-child,.gaf-graphite .gaf-table td:first-child{padding-left:10px}}
@media(prefers-reduced-motion:reduce){.gaf-graphite .m3f-btn,.gaf-graphite .m3f-tab,.gaf-graphite .m3f-main{transition:none;animation:none}}
`;
  document.head.append(style);document.body.classList.add('gaf-graphite');
  const sidebar=N('nav','gaf-nav');sidebar.setAttribute('aria-label','Secciones de Fortnite Infinite');
  const brand=N('a','gaf-brand');brand.href='https://geoarmy.tv/mundo-03/index.html';brand.target='_top';const img=N('img');img.src='https://geoarmy.tv/logo.png';img.alt='';const brandtext=N('div');brandtext.append(N('strong','','GEO ARMY'),N('small','','FORTNITE INFINITE'));brand.append(img,brandtext);sidebar.append(brand);
  const navlist=N('div');navlist.append(N('div','gaf-navlabel','MUNDO 03'));items.forEach(x=>navlist.append(navitem(x)));sidebar.append(navlist);const foot=N('div','gaf-navfoot'),back=N('a','gaf-navitem');back.href='https://geoarmy.tv/#inicio';back.target='_top';back.append(ico('back'),N('span','','Volver al universo'));foot.append(back);sidebar.append(foot);root.prepend(sidebar);
  const mobile=N('nav','gaf-mobile');mobile.setAttribute('aria-label','Secciones de Fortnite Infinite');[0,1,2,4].forEach((x,i)=>mobile.append(navitem(items[x],['Mundo','Carrera','Ranking','Espíritus'][i])));const details=N('details'),summary=N('summary');summary.append(ico('menu'),N('span','','Más'));const more=N('div','gaf-morelist');[3,5,6,7].forEach(i=>more.append(navitem(items[i])));const mb=back.cloneNode(true);more.append(mb);details.append(summary,more);mobile.append(details);root.append(mobile);
  const hero=$('m3fHero'),heroText=hero.querySelector('.m3f-hero-text'),pagehead=N('div','gaf-pagehead');pagehead.append(heroText.querySelector('.m3f-eyebrow'),$('m3fTitulo'),N('p','gaf-sub','Tu rendimiento en Fortnite, en un solo lugar.'));hero.before(pagehead);heroText.append($('m3fChips'));
  const actions=N('div','gaf-profileactions'),manage=N('button','m3f-btn m3f-btn-ghost');manage.type='button';manage.append(ico('settings'),N('span','','Administrar cuenta'));manage.addEventListener('click',()=>{$('m3fLink').scrollIntoView({block:'center'});const field=$('m3fLink').querySelector('input:not([disabled]),button:not([disabled])');if(field)field.focus({preventScroll:true});});actions.append(manage);hero.append(actions);
  const stats=main.querySelector('.m3f-main'),side=main.querySelector('.m3f-side'),toolbar=stats.querySelector('.m3f-toolbar'),title=N('div');title.append(N('h2','gaf-sectionheading','Rendimiento general'),$('m3fScopeLabel'));toolbar.prepend(title);stats.insertBefore(side,$('m3fFine'));const secondary=N('div','gaf-secondary');side.insertBefore(secondary,$('m3fLink'));side.append($('m3fSync'),$('m3fLink'));
  const metrics={'Victorias':['#f7ce68','trophy',0],'Eliminaciones':['#ff9c91','crosshair',1],'K/D':['#b9a4ff','chart',2],'% de victorias':['#57e0ce','percent',3],'Partidas jugadas':['#83c9ff','game',4],'Partidas':['#83c9ff','game',4],'Tiempo jugado':['#acbbd1','clock',5],'Muertes':['#ffb58d','target',6],'Pase de Batalla':['#f7ce68','layers',7]};
  const modeColors=['#83c9ff','#b9a4ff','#ffb58d','#57e0ce','#aab8cd'];
  function pct(text){const v=String(text).trim().replace(/\s/g,'').replace(',','.');if(!/^\d+(?:\.\d+)?%$/.test(v))return null;const n=Number(v.slice(0,-1));return Number.isFinite(n)&&n>=0&&n<=100?n:null;}
  function decorate(){
    const kpis=$('m3fKpis'),cards=Array.from(kpis.querySelectorAll('.m3f-kpi')),extras=[];
    for(const card of cards){const label=card.querySelector('.m3f-kpi-label'),m=metrics[label.textContent.trim()];if(!m)continue;card.style.setProperty('--metric',m[0]);card.style.order=String(m[2]);if(!label.querySelector('svg'))label.prepend(ico(m[1]));if(m[2]>=6)extras.push(card);}
    if(extras.length){extras.sort((a,b)=>Number(b.style.order)-Number(a.style.order));secondary.replaceChildren(...extras);}
    const refresh=$('m3fSync').querySelector('#m3fRefresh');if(refresh){const old=actions.querySelector('#m3fRefresh');if(old)old.remove();actions.append(refresh);}
    const modes=$('m3fModes'),list=modes.querySelector('.m3f-modes');if(!list)return;
    const rows=Array.from(list.querySelectorAll('.m3f-mode'));if(!rows.length)return;
    const heading=modes.querySelector('.m3f-sec-title');if(heading)heading.textContent='Rendimiento por modalidad';
    const wrap=N('div','gaf-tablewrap');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Estadísticas por modalidad; desplazamiento horizontal');
    const table=N('table','gaf-table');table.setAttribute('aria-label','Comparación de modalidades');const head=N('thead'),hr=N('tr');['Modalidad','Victorias','K/D','Win %','Elim.','Partidas','Muertes','Tiempo'].forEach(t=>{const th=N('th','',t);th.scope='col';hr.append(th);});head.append(hr);const body=N('tbody');table.append(head,body);wrap.append(table);
    const series=[];
    rows.forEach((card,i)=>{const name=card.querySelector('h3')?.textContent||'Modalidad',values={};card.querySelectorAll('dl>div').forEach(d=>{const dt=d.querySelector('dt'),dd=d.querySelector('dd');if(dt&&dd)values[dt.textContent]=dd.textContent;});const count=card.querySelector('.m3f-mode-head span')?.textContent?.replace(/\s+partidas$/i,'')||'—';const color=modeColors[i%modeColors.length],tr=N('tr'),th=N('th');th.scope='row';const label=N('span','gaf-mode-name');label.style.setProperty('--mode',color);label.append(ico(i===0?'user':'game'),N('span','',name));th.append(label);tr.append(th);const wr=values['% vict.']||'—';[values.Victorias,values['K/D'],wr,values['Elim.']||values.Eliminaciones,values.Partidas||(/^[\d.,\s]+$/.test(count)?count:'—'),values.Muertes,values.Tiempo].forEach(v=>tr.append(N('td','',v??'—')));body.append(tr);const rate=pct(wr);if(rate!==null)series.push({name,rate,wr,color});});
    list.replaceWith(wrap);
    if(series.length){const panel=N('section','gaf-breakdown');panel.setAttribute('aria-label','Tasa de victoria por modalidad, escala de cero a cien por ciento');panel.append(N('h3','','Tasa de victoria por modalidad · 0–100 %'));series.forEach(s=>{const row=N('div','gaf-modebar');row.style.setProperty('--mode',s.color);const track=N('div','gaf-track'),bar=N('i');bar.style.width=s.rate+'%';track.setAttribute('aria-hidden','true');track.append(bar);row.append(N('span','',s.name),track,N('strong','',s.wr));panel.append(row);});wrap.after(panel);}
  }
  document.addEventListener('m3f:carrera-updated',decorate);decorate();
})();
