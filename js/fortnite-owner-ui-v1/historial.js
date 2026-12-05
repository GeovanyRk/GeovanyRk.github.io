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
/* Mundo 03 — Fortnite · Lógica del HISTORIAL de temporadas (sin DOM, sin datos de prueba, apta para producción).
   Reutiliza el contrato de «Mi carrera» (fortnite-model.js): el historial NO tiene otra fuente de estadísticas; usa las mismas
   Stats/Scope, el mismo estado de sincronización y el mismo eje de «acceso». Un adaptador entrega un History; la interfaz
   (js/historial.js) solo pinta lo que sale de aquí.

   History (schema 1) = {
     schema: 1, source: 'mock' | 'gateway' | string, synthetic: boolean,
     link:    { state, epicName },                  // MISMA forma que Profile.link
     privacy: { stats: 'public' | 'private' } | null,
     sync:    { status, lastUpdated, lastAttempt?, error? },   // MISMA forma que Profile.sync
     seasons: [{
       id: string, label: string,
       status: 'current' | 'closed',                // como máximo UNA temporada actual
       startedAt?: ISO | null, endedAt?: ISO | null,// pueden no estar disponibles (null); una temporada actual nunca tiene cierre
       completeness: 'complete' | 'partial' | 'provisional',
       recordedFrom?: ISO | null, recordedTo?: ISO | null,   // primer y último registro propio de ESA temporada
       basis?: 'season',                            // 'lifetime' (acumulado histórico) se RECHAZA: no es una temporada
       scope: Scope | null,                         // totales de la temporada (MISMA forma que Profile.scopes.*)
       series?: [{ at: ISO, stats: Stats }]         // instantáneas propias, ACUMULADAS dentro de la temporada
     }]
   }

   FUENTE: Fortnite-API.com solo entrega «season» (la temporada en curso) y «lifetime». Las temporadas CERRADAS salen del historial
   que GEO ARMY guarda por su cuenta: al cerrarse una temporada se conserva su última instantánea. No se reconstruyen temporadas
   anteriores a partir de datos acumulados ni se inventan registros retrospectivos: si no hay registro, no hay temporada.
   La temporada en curso se alimenta del MISMO Profile.scopes.season que Mi carrera (una sola fuente de estadísticas).

   COMPLETITUD (qué tan fiable es el registro, no si los números son altos o bajos):
     · complete    — temporada cerrada con registro propio desde el inicio hasta el cierre.
     · partial     — cerrada, pero con huecos (cuenta vinculada tras el inicio, instantáneas perdidas o descartadas). Los totales
                     valen «hasta el último registro» y los récords solo usan los intervalos consecutivos.
     · provisional — temporada en curso: las cifras todavía cambian.
   RÉCORDS: se calculan SOLO a partir de las instantáneas propias (diferencia entre dos instantáneas consecutivas, hasta 8 días de
   separación). La API no entrega partidas individuales, rachas, coronas ni cofres: no existen aquí.
   NO se generan recompensas, XP, monedas ni V-Bucks por cerrar una temporada. */
(function () {
  'use strict';
  var NS = (window.GeoArmyFortnite = window.GeoArmyFortnite || {});

  var DAY = 24 * 3600 * 1000;
  NS.HISTORY_DEFAULTS = { maxGapMs: 8 * DAY, recordMinMatches: 10, closeGraceMs: 36 * 3600 * 1000 };
  var COMPLETENESS = ['complete', 'partial', 'provisional'];
  var COUNTERS = ['wins', 'kills', 'matches', 'deaths', 'minutesPlayed'];

  /* Métricas del historial (las del contrato). `good` = sentido en que mejora (para colorear comparaciones). */
  NS.HISTORY_METRICS = [
    { id: 'wins', stat: 'wins', label: 'Victorias', short: 'Victorias', kind: 'total', good: 'up', fmt: 'int' },
    { id: 'kills', stat: 'kills', label: 'Eliminaciones', short: 'Elim.', kind: 'total', good: 'up', fmt: 'int' },
    { id: 'matches', stat: 'matches', label: 'Partidas', short: 'Partidas', kind: 'total', good: 'up', fmt: 'int' },
    { id: 'deaths', stat: 'deaths', label: 'Muertes', short: 'Muertes', kind: 'total', good: 'down', fmt: 'int' },
    { id: 'kd', stat: 'kd', label: 'K/D', short: 'K/D', kind: 'ratio', good: 'up', fmt: 'kd' },
    { id: 'winRate', stat: 'winRate', label: '% de victorias', short: '% vict.', kind: 'ratio', good: 'up', fmt: 'pct' },
    { id: 'time', stat: 'minutesPlayed', label: 'Tiempo jugado', short: 'Tiempo', kind: 'total', good: 'up', fmt: 'time' }
  ];
  NS.getHistoryMetric = function (id) {
    return NS.HISTORY_METRICS.filter(function (m) { return m.id === id; })[0] || NS.HISTORY_METRICS[0];
  };
  /** Formato de un valor de una métrica (null/undefined → «—»; un 0 se muestra como 0). */
  NS.formatHistoryValue = function (m, v, short) {
    if (typeof m === 'string') m = NS.getHistoryMetric(m);
    if (v === null || v === undefined) return '—';
    var f = NS.fmt;
    return m.fmt === 'kd' ? f.dec(v, 2) : m.fmt === 'pct' ? f.pct(v) : m.fmt === 'time' ? (short ? f.timeShort(v) : f.time(v)) : f.int(v);
  };

  function iso(v) { return v && !isNaN(Date.parse(v)) ? new Date(v).toISOString() : null; }
  function ms(v) { return v ? Date.parse(v) : null; }
  function hasAny(o) { return !!o && Object.keys(o).some(function (k) { return o[k] !== null && o[k] !== undefined; }); }

  /* ---------- Normalización ---------- */
  function normSeries(raw, startedAt, endedAt) {
    var out = [], dropped = 0, last = null, lo = ms(startedAt), hi = endedAt ? ms(endedAt) + NS.HISTORY_DEFAULTS.closeGraceMs : null;
    var pts = (Array.isArray(raw) ? raw : []).map(function (p) { return p && iso(p.at) ? { at: iso(p.at), t: Date.parse(p.at), stats: NS.normStats(p.stats) } : null; })
      .filter(function (p) { if (!p || !p.stats) { dropped++; return false; } return true; });
    pts.sort(function (a, b) { return a.t - b.t; });
    pts.forEach(function (p) {
      if ((lo !== null && p.t < lo) || (hi !== null && p.t > hi)) { dropped++; return; }          // fuera de la ventana de la temporada: no le pertenece
      if (last && p.t === last.t) { dropped++; return; }                                          // instantánea repetida
      if (last && COUNTERS.some(function (k) { return p.stats[k] !== null && last.stats[k] !== null && p.stats[k] < last.stats[k]; })) { dropped++; return; } // un contador de temporada no baja
      out.push(p); last = p;
    });
    return { points: out, dropped: dropped };
  }

  /** Valida y completa un History de cualquier adaptador. Nunca lanza: lo dudoso pasa a vacío/'error'/'partial'. */
  NS.normalizeHistory = function (raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var link = raw.link || {};
    var out = {
      schema: NS.SCHEMA, source: String(raw.source || 'desconocido'), synthetic: raw.synthetic === true,
      link: { state: ['none', 'unverified', 'verified'].indexOf(link.state) >= 0 ? link.state : 'none', epicName: link.epicName ? String(link.epicName) : null },
      privacy: raw.privacy && raw.privacy.stats === 'private' ? { stats: 'private' } : (raw.privacy ? { stats: 'public' } : null),
      sync: NS.normSync(raw.sync), seasons: [], rejected: 0
    };
    var seen = {}, haveCurrent = false;
    (Array.isArray(raw.seasons) ? raw.seasons : []).forEach(function (s, idx) {
      if (!s || s.id === undefined || s.id === null || s.id === '') return;
      var id = String(s.id);
      if (seen[id]) return;                                          // id repetido: gana el primero
      seen[id] = 1;
      if (s.basis === 'lifetime' || id === 'lifetime') { out.rejected++; return; }   // acumulado histórico ≠ temporada
      var notes = [];
      var current = (s.status === 'current' || (raw.currentSeasonId !== undefined && String(raw.currentSeasonId) === id)) && !haveCurrent;
      if ((s.status === 'current' || String(raw.currentSeasonId) === id) && !current) notes.push('duplicate_current');
      if (current) haveCurrent = true;
      var startedAt = iso(s.startedAt), endedAt = current ? null : iso(s.endedAt);
      if (startedAt && endedAt && Date.parse(startedAt) > Date.parse(endedAt)) { startedAt = null; endedAt = null; notes.push('dates_invalid'); }
      var scope = NS.normScope(s.scope);
      var sr = normSeries(s.series, startedAt, endedAt);
      if (sr.dropped) notes.push('series_trimmed');
      var comp = COMPLETENESS.indexOf(s.completeness) >= 0 ? s.completeness : 'partial';   // lo dudoso es parcial
      if (current) comp = 'provisional';
      else if (comp === 'provisional') comp = 'partial';                                    // una temporada cerrada ya no es provisional
      if (!current && comp === 'complete' && (!scope || !hasAny(scope.overall) || sr.dropped)) comp = 'partial';
      out.seasons.push({
        id: id, label: String(s.label || id).slice(0, 60), status: current ? 'current' : 'closed',
        startedAt: startedAt, endedAt: endedAt, completeness: comp,
        recordedFrom: iso(s.recordedFrom) || (sr.points[0] ? sr.points[0].at : null),
        recordedTo: iso(s.recordedTo) || (sr.points.length ? sr.points[sr.points.length - 1].at : null),
        scope: scope, overall: scope ? scope.overall : null,
        hasData: !!(scope && hasAny(scope.overall)),
        series: sr.points, notes: notes, _i: idx
      });
    });
    out.seasons.sort(function (a, b) {
      if (a.status !== b.status) return a.status === 'current' ? -1 : 1;
      var ka = ms(a.endedAt) || ms(a.startedAt) || ms(a.recordedTo), kb = ms(b.endedAt) || ms(b.startedAt) || ms(b.recordedTo);
      if (ka !== null && kb !== null && ka !== kb) return kb - ka;      // más reciente primero
      return a._i - b._i;
    });
    return out;
  };

  /** Estado de la vista: mismo eje de «acceso» que Mi carrera + «empty» (cuenta vinculada sin ninguna temporada registrada). */
  NS.deriveHistoryView = function (h, now) {
    var d = NS.deriveAccess(h.link, h.privacy, h.sync, h.seasons.length > 0, now);
    var closed = h.seasons.filter(function (s) { return s.status === 'closed'; });
    d.access = d.access === 'unavailable' ? 'empty' : d.access;
    d.current = h.seasons.filter(function (s) { return s.status === 'current'; })[0] || null;
    d.closed = closed;
    d.counts = {
      total: h.seasons.length, closed: closed.length, complete: closed.filter(function (s) { return s.completeness === 'complete'; }).length,
      partial: closed.filter(function (s) { return s.completeness === 'partial'; }).length, provisional: h.seasons.length - closed.length
    };
    d.showData = d.showStats;                                          // hay temporadas que enseñar (no privadas, no sin vincular)
    return d;
  };

  /* ---------- Cobertura (texto verificable de la completitud) ---------- */
  NS.describeCoverage = function (s) {
    var f = NS.fmt, d = function (v) { return new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(v)); };
    var parts = [];
    if (s.status === 'current') return { code: 'provisional', label: 'Provisional', text: 'La temporada sigue en curso: las cifras cambian con cada sincronización.' };
    if (s.completeness === 'complete') return { code: 'complete', label: 'Completo', text: 'Registro propio desde el inicio hasta el cierre de la temporada.' };
    if (!s.hasData) parts.push('No hay estadísticas guardadas de esta temporada.');
    else {
      if (s.recordedFrom && (!s.startedAt || ms(s.recordedFrom) - ms(s.startedAt) > NS.HISTORY_DEFAULTS.maxGapMs)) parts.push('El registro empieza el ' + d(s.recordedFrom) + (s.startedAt ? ' (la temporada empezó el ' + d(s.startedAt) + ')' : '; no se conoce la fecha de inicio') + '.');
      if (s.recordedTo && s.endedAt && ms(s.endedAt) - ms(s.recordedTo) > NS.HISTORY_DEFAULTS.maxGapMs) parts.push('El último registro es del ' + d(s.recordedTo) + ' (la temporada cerró el ' + d(s.endedAt) + '): los totales son «hasta esa fecha».');
      if (hasGap(s)) parts.push('Faltan instantáneas intermedias: los récords solo usan intervalos consecutivos.');
      if (s.notes.indexOf('series_trimmed') >= 0) parts.push('Se descartaron registros que no pertenecían a esta temporada.');
    }
    if (!parts.length) parts.push('El registro de esta temporada está incompleto.');
    return { code: 'partial', label: 'Parcial', text: parts.join(' ') };
  };
  function hasGap(s) {
    for (var i = 1; i < s.series.length; i++) if (s.series[i].t - s.series[i - 1].t > NS.HISTORY_DEFAULTS.maxGapMs) return true;
    return false;
  }

  /* ---------- Periodos y récords (solo a partir de instantáneas propias) ---------- */
  var ZERO = { wins: 0, kills: 0, matches: 0, deaths: 0, minutesPlayed: 0 };
  /** Intervalos consecutivos de una temporada: [{from,to,days,wins,kills,matches,deaths,minutesPlayed,kd,winRate}]. */
  NS.seasonPeriods = function (s) {
    var pts = s.series.map(function (p) { return { t: p.t, at: p.at, st: p.stats }; }), out = [], D = NS.HISTORY_DEFAULTS;
    // Base cero en el inicio SOLO si la temporada empezó y el primer registro llega enseguida (no se inventa lo anterior).
    if (s.startedAt && pts.length && pts[0].t - Date.parse(s.startedAt) <= D.maxGapMs) pts.unshift({ t: Date.parse(s.startedAt), at: s.startedAt, st: ZERO });
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i];
      if (b.t - a.t > D.maxGapMs) continue;                          // hueco: no se atribuye a un intervalo
      var p = { from: a.at, to: b.at, days: (b.t - a.t) / DAY };
      var ok = COUNTERS.every(function (k) { return a.st[k] !== null && a.st[k] !== undefined && b.st[k] !== null && b.st[k] !== undefined; });
      COUNTERS.forEach(function (k) { p[k] = ok ? Math.max(0, b.st[k] - a.st[k]) : null; });
      p.kd = ok && p.deaths > 0 && p.matches >= D.recordMinMatches ? p.kills / p.deaths : null;
      p.winRate = ok && p.matches >= D.recordMinMatches ? (p.wins / p.matches) * 100 : null;
      out.push(p);
    }
    return out;
  };
  var REC = [
    { id: 'bestWins', label: 'Más victorias en un periodo', stat: 'wins', fmt: 'int' },
    { id: 'bestKills', label: 'Más eliminaciones en un periodo', stat: 'kills', fmt: 'int' },
    { id: 'bestMatches', label: 'Más partidas en un periodo', stat: 'matches', fmt: 'int' },
    { id: 'bestTime', label: 'Más tiempo jugado en un periodo', stat: 'minutesPlayed', fmt: 'time' },
    { id: 'bestKd', label: 'Mejor K/D en un periodo', stat: 'kd', fmt: 'kd' },
    { id: 'bestWinRate', label: 'Mejor % de victorias en un periodo', stat: 'winRate', fmt: 'pct' }
  ];
  NS.HISTORY_RECORDS = REC;
  /** Récords de una temporada: [{id,label,stat,fmt,value,from,to}] (solo los que existen; vacío si no hay intervalos). */
  NS.seasonRecords = function (s) {
    var per = NS.seasonPeriods(s), out = [];
    REC.forEach(function (r) {
      var best = null;
      per.forEach(function (p) {
        var v = p[r.stat];
        if (v === null || v === undefined || v <= 0) return;         // un 0 no es un récord
        if (!best || v > best.value) best = { id: r.id, label: r.label, stat: r.stat, fmt: r.fmt, value: v, from: p.from, to: p.to }; // empate: el primero (más antiguo)
      });
      if (best) out.push(best);
    });
    return out;
  };
  NS.formatRecord = function (r) {
    return r.fmt === 'kd' ? NS.fmt.dec(r.value, 2) : r.fmt === 'pct' ? NS.fmt.pct(r.value) : r.fmt === 'time' ? NS.fmt.time(r.value) : NS.fmt.int(r.value);
  };
  /** Qué temporada ostenta el mejor valor de cada récord: { [recordId]: seasonId }. Empate: la más reciente (orden de la lista). */
  NS.recordLeaders = function (seasons) {
    var best = {}, leaders = {};
    seasons.forEach(function (s) {
      NS.seasonRecords(s).forEach(function (r) {
        if (best[r.id] === undefined || r.value > best[r.id]) { best[r.id] = r.value; leaders[r.id] = s.id; }
      });
    });
    return leaders;
  };

  /* ---------- Comparación entre temporadas ---------- */
  function seasonDays(s) {
    var a = ms(s.startedAt), b = s.status === 'current' ? Date.now() : ms(s.endedAt);
    return a !== null && b !== null && b >= a ? Math.max(1, Math.round((b - a) / DAY)) : null;
  }
  /** Compara B respecto a A. Una temporada provisional/parcial o de otra duración se avisa: los totales no son comparables sin más. */
  NS.compareSeasons = function (a, b) {
    var da = seasonDays(a), db = seasonDays(b), diffLen = da !== null && db !== null && Math.max(da, db) / Math.min(da, db) > 1.25;
    var warns = [];
    if (a.status === 'current') warns.push({ code: 'a_provisional', text: a.label + ' está en curso: sus cifras todavía cambian.' });
    if (b.status === 'current') warns.push({ code: 'b_provisional', text: b.label + ' está en curso: sus cifras todavía cambian.' });
    if (a.completeness === 'partial') warns.push({ code: 'a_partial', text: 'El registro de ' + a.label + ' es parcial.' });
    if (b.completeness === 'partial') warns.push({ code: 'b_partial', text: 'El registro de ' + b.label + ' es parcial.' });
    if (diffLen) warns.push({ code: 'different_length', text: 'Las temporadas duran distinto (' + da + ' y ' + db + ' días): los totales no son comparables; K/D y % de victorias sí.' });
    var rows = NS.HISTORY_METRICS.map(function (m) {
      var va = a.overall ? a.overall[m.stat] : null, vb = b.overall ? b.overall[m.stat] : null;
      va = va === undefined ? null : va; vb = vb === undefined ? null : vb;
      var row = { metric: m, a: va, b: vb, diff: null, pct: null, tone: 'na' };
      if (va !== null && vb !== null) {
        row.diff = vb - va;
        row.pct = va > 0 ? (row.diff / va) * 100 : null;
        var eps = m.fmt === 'kd' ? 0.005 : m.fmt === 'pct' ? 0.05 : 0.5;
        row.tone = Math.abs(row.diff) < eps ? 'flat' : (row.diff > 0) === (m.good === 'up') ? 'good' : 'bad';
        if (diffLen && m.kind === 'total') row.tone = row.tone === 'flat' ? 'flat' : 'neutral';   // otra duración: no se juzga como mejora o empeoramiento
      }
      return row;
    });
    return { a: a, b: b, daysA: da, daysB: db, rows: rows, warnings: warns, missing: rows.some(function (r) { return r.a === null || r.b === null; }) };
  };
  NS.seasonDays = seasonDays;

  /** Valores de una temporada para la gráfica de evolución DENTRO de ella.
      mode 'cumulative' → valor acumulado en cada instantánea; 'period' → valor de cada intervalo consecutivo. */
  NS.seasonSeries = function (s, metricId, mode) {
    var m = NS.getHistoryMetric(metricId), out = [];
    if (mode === 'period') {
      NS.seasonPeriods(s).forEach(function (p) { out.push({ at: p.to, t: Date.parse(p.to), v: p[m.stat] === undefined ? null : p[m.stat] }); });
    } else {
      s.series.forEach(function (p) { out.push({ at: p.at, t: p.t, v: p.stats[m.stat] === undefined ? null : p.stats[m.stat] }); });
    }
    return out;
  };
})();

;
/* Mundo 03 — Fortnite · ayudas de interfaz compartidas (DOM seguro). Las usa el Ranking.
   js/mi-carrera.js (aprobado) conserva sus propias copias: no se toca; podrá migrar a este módulo más adelante.
   Todo texto se inserta con textContent/createTextNode (nunca innerHTML con datos): los nombres de jugador son entrada de usuario.
   Los iconos son constantes estáticas propias. */
(function () {
  'use strict';
  var UI = (window.GeoArmyUI = window.GeoArmyUI || {});

  UI.el = function (tag, attrs) {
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
  };
  UI.fill = function (node) {
    node.textContent = '';
    (function add(list) {
      list.forEach(function (c) {
        if (Array.isArray(c)) return add(c);
        if (c) node.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
      });
    })(Array.prototype.slice.call(arguments, 1));
    return node;
  };

  UI.ICONS = {
    shield: '<path d="M12 3l7.5 3v5.5c0 4.7-3.1 8.1-7.5 9.5-4.4-1.4-7.5-4.8-7.5-9.5V6z"/>',
    check: '<path d="M8.5 12.2l2.5 2.5 4.8-5"/>',
    help: '<path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5"/><path d="M12 16.6v.2"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    sync: '<path d="M20 11a8 8 0 0 0-14.5-3.5L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14.5 3.5L20 15"/><path d="M20 20v-5h-5"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5"/><path d="M12 17.4v.2"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 8v.2"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/>',
    flask: '<path d="M9.5 3.5h5"/><path d="M10.5 3.5v5.2L5.2 17.6A2 2 0 0 0 7 20.5h10a2 2 0 0 0 1.8-2.9l-5.3-8.9V3.5"/><path d="M8.2 14.5h7.6"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2 2 0 0 0 2 4"/><path d="M16 6h2.5a2 2 0 0 1-2 4"/><path d="M12 13v4"/><path d="M9 20h6"/><path d="M10 17h4"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.2-4.2"/>',
    up: '<path d="M12 19V6"/><path d="M6.5 11.5L12 6l5.5 5.5"/>',
    down: '<path d="M12 5v13"/><path d="M6.5 12.5L12 18l5.5-5.5"/>',
    users: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9.5" r="2.2"/><path d="M16 14.2A4.5 4.5 0 0 1 20.5 19"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.4"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3"/>',
    spark: '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/>'
  };
  UI.icon = function (name) {
    var s = UI.el('span', { class: 'm3f-ico', 'aria-hidden': 'true' });
    s.innerHTML = '<svg viewBox="0 0 24 24" focusable="false">' + (UI.ICONS[name] || '') + '</svg>'; // constantes propias, sin datos de usuario
    return s;
  };
  UI.chip = function (tone, ico, text, extra) {
    return UI.el('span', { class: 'm3f-chip m3f-tone-' + tone + (extra ? ' ' + extra : '') }, UI.icon(ico), UI.el('span', { text: text }));
  };
  UI.announce = function (msg) {
    var l = document.getElementById('m3fLive');
    if (l) { l.textContent = ''; setTimeout(function () { l.textContent = msg; }, 30); }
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
        if(!data||data.ok!==true){reject(new Error(data?.message||'Tracker no disponible.'));return;}
        const raw=data.data;
        if(action==='profile'||action==='link'||action==='unlink'||action==='refresh'){
          lastProfile=NS.normalizeProfile(raw);lastProfile.source='gateway';
          if(!lastProfile.scopes.season)lastProfile.battlePass=null;
          resolve(lastProfile);
        }else resolve(raw);
      };
      mc.port1.onmessageerror=()=>{finish();reject(new Error('Respuesta inválida del Tracker.'));};
      try{window.parent.postMessage({type:'gaf-owner-tracker',channel,action,body},ORIGIN,[mc.port2]);}
      catch(e){finish();reject(new Error('No se pudo conectar al Tracker.'));}
    });
  }
  NS.adapters.gateway={id:'gateway',enabled:true,getProfile:()=>request('profile'),link:epicName=>request('link',{epicName}),unlink:()=>request('unlink'),refresh:()=>request('refresh'),getLeaderboard:()=>request('leaderboard'),getHistory:()=>request('history')};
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
    if(fine)fine.textContent+=' · Acceso privado OWNER. Vinculación por nombre sin verificar; las lecturas son temporales.';
  });
})();
;
/* Mundo 03 — Fortnite · «Historial» · controlador de interfaz.
   Solo conoce el contrato (fortnite-model.js), la lógica del historial (fortnite-history.js) y un adaptador
   (gateway si está activo; si no, el de prueba en TEST). No calcula estadísticas propias: pinta lo que entrega el adaptador.
   Todo texto de datos se inserta con textContent (nunca innerHTML); los gráficos son SVG construidos con createElementNS. */
(function () {
  'use strict';
  var NS = window.GeoArmyFortnite, UI = window.GeoArmyUI;
  var el = UI.el, fill = UI.fill, icon = UI.icon, chip = UI.chip, announce = UI.announce, F = NS.fmt;
  var $ = function (id) { return document.getElementById(id); };
  var adapter = NS.adapters.gateway && NS.adapters.gateway.enabled ? NS.adapters.gateway : (NS.adapters.mock || null);

  var S = { h: null, error: '', busy: false, req: 0, metric: 'wins', mode: 'cumulative', sel: null, cmpA: null, cmpB: null };
  try { var mv = localStorage.getItem('m3f:historial:metric'); if (NS.HISTORY_METRICS.some(function (m) { return m.id === mv; })) S.metric = mv; } catch (e) { /* sin almacenamiento */ }

  var ACCESS = {
    loading: { tone: 'info', ico: 'sync', text: 'Cargando…' },
    syncing: { tone: 'info', ico: 'sync', text: 'Sincronizando…' },
    available: { tone: 'ok', ico: 'check', text: 'Historial disponible' },
    empty: { tone: 'idle', ico: 'info', text: 'Sin temporadas registradas' },
    none: { tone: 'idle', ico: 'link', text: 'Sin cuenta vinculada' },
    private: { tone: 'priv', ico: 'lock', text: 'Estadísticas privadas' },
    error: { tone: 'err', ico: 'alert', text: 'Error de API' },
    stale: { tone: 'warn', ico: 'clock', text: 'Datos desactualizados' }
  };
  var SVGNS = 'http://www.w3.org/2000/svg';

  /* ---------- derivados ---------- */
  function view() {
    if (!S.h) return { h: null, access: S.error && !S.busy ? 'error' : 'loading' };
    var v = NS.deriveHistoryView(S.h), access = v.access;
    if (S.busy) access = 'syncing'; else if (S.error) access = 'error';
    v.h = S.h; v.access = access; return v;
  }
  function isSynthetic(v) { return v.h ? v.h.synthetic : !!(adapter && adapter.id === 'mock'); }
  function seasonById(id) { return S.h ? S.h.seasons.filter(function (s) { return s.id === id; })[0] || null : null; }
  function short(s) { return String(s.label).replace(/^Temporada\s+/i, ''); }
  function dshort(iso) { try { return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(iso)); } catch (e) { return iso; } }
  function dlong(iso) { try { return new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(iso)); } catch (e) { return iso; } }
  function ensureSelection() {
    var list = S.h ? S.h.seasons : [];
    if (!list.length) { S.sel = S.cmpA = S.cmpB = null; return; }
    if (!seasonById(S.sel)) S.sel = (list.filter(function (s) { return s.status === 'current'; })[0] || list[0]).id;
    if (!seasonById(S.cmpB)) S.cmpB = list[0].id;
    if (!seasonById(S.cmpA) || S.cmpA === S.cmpB) { var other = list.filter(function (s) { return s.id !== S.cmpB; })[0]; S.cmpA = other ? other.id : null; }
  }
  function datesText(s) {
    var days = NS.seasonDays(s), dur = days ? ' · ' + days + (days === 1 ? ' día' : ' días') + (s.status === 'current' ? ' hasta hoy' : '') : '';
    if (s.status === 'current') return (s.startedAt ? 'Desde ' + dlong(s.startedAt) : 'Inicio no disponible') + ' · en curso' + dur;
    return (s.startedAt ? dlong(s.startedAt) : 'Inicio no disponible') + ' → ' + (s.endedAt ? dlong(s.endedAt) : 'cierre no disponible') + dur;
  }
  function coverChip(s, small) {
    var c = NS.describeCoverage(s);
    return el('span', { class: 'm3f-hs-cover is-' + c.code + (small ? ' is-sm' : ''), title: c.text }, el('span', { class: 'm3f-hs-dot is-' + c.code, 'aria-hidden': 'true' }), el('span', { text: c.label }));
  }

  /* ---------- Hero, aviso y resumen ---------- */
  function renderHero(v) {
    var ac = ACCESS[v.access];
    fill($('m3fChips'),
      isSynthetic(v) ? el('span', { class: 'm3f-chip m3f-tone-test', title: 'Ningún dato de esta página es real' }, icon('flask'), el('span', { text: 'TEST · datos sintéticos' })) : null,
      chip(ac.tone, ac.ico, ac.text));
  }
  function lastText(h, v) { return h && h.sync.lastUpdated ? F.ago(v.ageMs) + ' (' + F.date(h.sync.lastUpdated) + ')' : null; }
  function renderBanner(v) {
    var slot = $('m3fBanner'), h = v.h, b = null, last = lastText(h, v), hint = ' Puedes volver a intentarlo con el botón de actualizar.';
    if (v.access === 'error') {
      var msg = (h && h.sync.error ? h.sync.error.message : S.error) || 'El servicio no respondió.';
      b = { tone: 'err', ico: 'alert', title: 'Error de API', text: msg + ' ' + (h && h.seasons.length ? 'Mostramos el último historial guardado' + (last ? '; la última sincronización correcta fue ' + last : '') + '.' : 'Todavía no hay ningún historial que mostrar.') + hint };
    } else if (v.access === 'stale') {
      b = { tone: 'warn', ico: 'clock', title: 'Datos desactualizados', text: 'La última sincronización correcta fue ' + last + '. La temporada en curso puede no reflejar las partidas más recientes.' + hint };
    } else if (v.access === 'private') {
      b = { tone: 'priv', ico: 'lock', title: 'Estadísticas privadas', text: 'Mientras tus estadísticas sean privadas no se pueden registrar temporadas. Hazlas públicas en Fortnite y actualiza.' };
    } else if (v.access === 'none') {
      b = { tone: 'idle', ico: 'link', title: 'Sin cuenta vinculada', text: 'Vincula tu cuenta de Epic en Mi carrera para que tus temporadas empiecen a registrarse.' };
    } else if (v.access === 'loading') {
      b = { tone: 'info', ico: 'sync', title: 'Cargando historial', text: 'Obteniendo tus temporadas registradas…' };
    } else if (v.access === 'syncing') {
      b = { tone: 'info', ico: 'sync', title: 'Sincronización en curso', text: h && h.seasons.length ? 'Actualizando el historial; mientras tanto se muestra el último guardado.' : 'Sincronizando tu historial…' };
    }
    if (!b) return fill(slot);
    fill(slot, el('div', { class: 'm3f-banner m3f-tone-' + b.tone, role: b.tone === 'err' ? 'alert' : null }, icon(b.ico),
      el('div', { class: 'm3f-banner-body' }, el('strong', { text: b.title }), el('span', { text: b.text }))));
  }
  function kpi(label, value, sub, cls) {
    return el('div', { class: 'm3f-kpi' + (cls ? ' ' + cls : '') + (value === '—' ? ' is-empty' : '') },
      el('span', { class: 'm3f-kpi-label', text: label }), el('strong', { class: 'm3f-kpi-value', text: value }), sub ? el('span', { class: 'm3f-kpi-sub', text: sub }) : null);
  }
  function renderMeta(v) {
    var h = v.h, c = v.counts, cur = v.current, shown = h && v.showData;
    var upd = '—', updSub = '';
    if (h && h.sync.lastUpdated) { upd = F.date(h.sync.lastUpdated); updSub = F.ago(v.ageMs); } else if (h) upd = 'Ninguna todavía';
    if (h && h.sync.lastAttempt && h.sync.lastAttempt !== h.sync.lastUpdated && v.access === 'error') updSub += (updSub ? ' · ' : '') + 'último intento: ' + F.ago(v.attemptAgeMs) + ' (falló)';
    fill($('m3fHsMeta'),
      kpi('Temporadas registradas', shown ? F.int(c.total) : (h ? '0' : '—'), shown ? F.int(c.closed) + (c.closed === 1 ? ' cerrada' : ' cerradas') + (cur ? ' · 1 en curso' : '') : ''),
      kpi('Registros completos', shown ? F.int(c.complete) : '—', shown ? (c.closed ? 'de ' + F.int(c.closed) + (c.closed === 1 ? ' cerrada' : ' cerradas') + (c.partial ? ' · ' + F.int(c.partial) + ' parcial' + (c.partial === 1 ? '' : 'es') : '') : 'Aún no hay temporadas cerradas') : ''),
      kpi('Temporada actual', shown && cur ? short(cur) : '—', shown && cur ? (cur.startedAt ? 'Desde ' + dlong(cur.startedAt) : 'Inicio no disponible') : '', 'm3f-kpi-date'),
      kpi('Última actualización', upd, updSub, 'm3f-kpi-date'));
  }
  function renderControls(v) {
    var b = $('m3fHsRefresh'), busy = S.busy, canRefresh = !(v.access === 'none' || v.access === 'private') || !v.h;
    b.disabled = busy;
    b.textContent = busy ? 'Actualizando…' : (v.access === 'error' ? 'Reintentar' : 'Actualizar');
    b.hidden = !canRefresh && !!v.h;
    $('m3fHsResults').setAttribute('aria-busy', busy || !S.h ? 'true' : 'false');
  }

  /* ---------- Lista de temporadas ---------- */
  var STAT_ROWS = [['wins', 'Victorias'], ['kills', 'Eliminaciones'], ['matches', 'Partidas'], ['deaths', 'Muertes'], ['kd', 'K/D'], ['winRate', '% victorias'], ['minutesPlayed', 'Tiempo']];
  function statValue(o, key) {
    var v = o ? o[key] : null; v = v === undefined ? null : v;
    return key === 'kd' ? F.dec(v, 2) : key === 'winRate' ? F.pct(v) : key === 'minutesPlayed' ? F.timeShort(v) : F.int(v);
  }
  function seasonCard(s, leaders) {
    var cur = s.status === 'current', sel = s.id === S.sel;
    var recs = Object.keys(leaders).filter(function (k) { return leaders[k] === s.id; }).length;
    var grid = el('dl', { class: 'm3f-hs-stats' });
    STAT_ROWS.forEach(function (r) {
      var v = s.overall ? s.overall[r[0]] : null, absent = v === null || v === undefined;
      grid.appendChild(el('div', { class: absent ? 'is-absent' : null }, el('dt', { text: r[1] }), el('dd', { text: statValue(s.overall, r[0]) })));
    });
    var id = 'hsc-' + s.id;
    return el('article', { class: 'm3f-hs-card ' + (cur ? 'is-current' : 'is-closed') + (sel ? ' is-selected' : ''), 'aria-labelledby': id },
      el('header', { class: 'm3f-hs-card-head' },
        el('h3', { id: id, class: 'm3f-hs-card-title', text: s.label }),
        el('span', { class: 'm3f-hs-status ' + (cur ? 'is-current' : 'is-closed') }, cur ? 'En curso' : 'Cerrada'),
        coverChip(s, true)),
      el('p', { class: 'm3f-hs-dates', text: datesText(s) }),
      s.hasData ? grid : el('p', { class: 'm3f-hs-nodata' }, icon('info'), el('span', { text: cur ? 'Aún no hay estadísticas en esta temporada.' : 'No hay estadísticas guardadas de esta temporada.' })),
      el('footer', { class: 'm3f-hs-card-foot' },
        recs ? el('span', { class: 'm3f-hs-star', title: 'Ostenta el mejor valor de todas tus temporadas en ' + recs + (recs === 1 ? ' récord' : ' récords') }, '★ ' + recs + (recs === 1 ? ' récord' : ' récords')) : el('span'),
        el('button', { type: 'button', class: 'm3f-btn m3f-btn-ghost m3f-hs-pick', 'aria-pressed': sel ? 'true' : 'false', 'aria-label': 'Ver detalle de ' + s.label,
          onclick: function () { S.sel = s.id; renderResults(view()); var d = $('m3fHsDetail'); if (d && d.scrollIntoView) d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); announce('Detalle de ' + s.label); } }, sel ? 'Seleccionada' : 'Ver detalle')));
  }
  function renderList(v) {
    var leaders = NS.recordLeaders(v.h.seasons), cur = v.current;
    fill($('m3fHsCurrent'), cur ? seasonCard(cur, leaders) : el('p', { class: 'm3f-hs-none' }, icon('info'), el('span', { text: 'No hay una temporada en curso registrada.' })));
    var closed = v.closed;
    $('m3fHsClosedT').hidden = false;
    fill($('m3fHsClosed'), closed.length ? closed.map(function (s) { return seasonCard(s, leaders); })
      : el('p', { class: 'm3f-hs-none' }, icon('info'), el('span', { text: 'Todavía no hay temporadas cerradas. La temporada en curso se guardará aquí cuando termine; GEO ARMY no reconstruye temporadas anteriores.' })));
    $('m3fHsClosed').classList.toggle('is-empty', !closed.length);
  }

  /* ---------- Detalle de la temporada seleccionada ---------- */
  function renderDetail(v) {
    var s = seasonById(S.sel), box = $('m3fHsDetail');
    if (!s) return fill(box);
    var cov = NS.describeCoverage(s), recs = NS.seasonRecords(s), leaders = NS.recordLeaders(v.h.seasons);
    var dl = el('dl', { class: 'm3f-dl m3f-hs-dl' },
      el('div', {}, el('dt', { text: 'Inicio' }), el('dd', { text: s.startedAt ? dlong(s.startedAt) : 'No disponible' })),
      el('div', {}, el('dt', { text: s.status === 'current' ? 'Cierre' : 'Cierre' }), el('dd', { text: s.status === 'current' ? 'En curso' : (s.endedAt ? dlong(s.endedAt) : 'No disponible') })),
      el('div', {}, el('dt', { text: 'Primer registro' }), el('dd', { text: s.recordedFrom ? dlong(s.recordedFrom) : '—' })),
      el('div', {}, el('dt', { text: 'Último registro' }), el('dd', { text: s.recordedTo ? dlong(s.recordedTo) : '—' })),
      el('div', {}, el('dt', { text: 'Instantáneas' }), el('dd', { text: F.int(s.series.length) })));
    var recBox;
    if (recs.length) {
      recBox = el('ul', { class: 'm3f-hs-records' }, recs.map(function (r) {
        var top = leaders[r.id] === s.id && v.h.seasons.length > 1;
        return el('li', { class: 'm3f-hs-record' + (top ? ' is-top' : '') },
          el('span', { class: 'm3f-hs-record-label', text: r.label }), el('strong', { class: 'm3f-hs-record-value', text: NS.formatRecord(r) }),
          el('span', { class: 'm3f-hs-record-when', text: dshort(r.from) + ' → ' + dshort(r.to) }),
          top ? el('span', { class: 'm3f-hs-star', text: '★ Mejor de tus temporadas' }) : null);
      }));
    } else {
      recBox = el('p', { class: 'm3f-hs-none' }, icon('info'), el('span', { text: s.series.length < 2 && !s.startedAt || !s.series.length
        ? 'Esta temporada no tiene instantáneas guardadas: no se pueden calcular récords (no se inventan).'
        : 'No hay intervalos consecutivos suficientes para calcular récords de esta temporada.' }));
    }
    fill(box,
      el('div', { class: 'm3f-card-head' }, el('h2', { class: 'm3f-card-title', id: 'm3fHsDetailT', text: 'Detalle · ' + s.label }),
        el('span', { class: 'm3f-hs-status ' + (s.status === 'current' ? 'is-current' : 'is-closed'), text: s.status === 'current' ? 'En curso' : 'Cerrada' }), coverChip(s)),
      el('p', { class: 'm3f-hs-covernote is-' + cov.code }, icon(cov.code === 'complete' ? 'check' : cov.code === 'partial' ? 'alert' : 'clock'), el('span', { text: cov.text })),
      dl,
      el('h3', { class: 'm3f-hs-sub', text: 'Récords personales de la temporada' }), recBox,
      el('p', { class: 'm3f-help m3f-hs-recnote', text: 'Los récords se calculan con las instantáneas propias (intervalos de hasta 8 días). Fortnite-API.com no entrega partidas individuales ni rachas, así que no hay récords por partida.' }));
    box.setAttribute('aria-labelledby', 'm3fHsDetailT');
  }

  /* ---------- Gráficas (SVG) ---------- */
  function svg(tag, attrs, kids) {
    var n = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { var v = attrs[k]; if (v !== null && v !== undefined && v !== false) n.setAttribute(k, String(v)); });
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function stext(x, y, str, attrs) { var t = svg('text', Object.assign({ x: x, y: y }, attrs || {})); t.textContent = str; return t; }
  function niceMax(v, isInt) {
    if (isInt && v < 5) return 5;                     // pocas unidades: marcas enteras (0…5)
    if (!(v > 0)) return 1;
    var p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  }
  function frame(W, H, pad, max, m, defs) {
    var g = svg('g', {}), ticks = 5, plotH = H - pad.t - pad.b;
    for (var i = 0; i <= ticks; i++) {
      var val = max * i / ticks, y = pad.t + plotH - plotH * i / ticks;
      g.appendChild(svg('line', { x1: pad.l, x2: W - pad.r, y1: y, y2: y, class: i ? 'hs-grid' : 'hs-axis' }));
      g.appendChild(stext(pad.l - 8, y + 4, NS.formatHistoryValue(m, m.fmt === 'int' ? Math.round(val) : val, true), { class: 'hs-tick', 'text-anchor': 'end' }));
    }
    return g;
  }
  function chartRoot(host, W, H, label) {
    var root = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': label, class: 'hs-svg' });
    host.textContent = ''; host.appendChild(root); return root;
  }
  function srTable(rows, head) {
    return el('table', { class: 'm3f-sr' }, el('caption', { text: head.caption }),
      el('thead', {}, el('tr', {}, head.cols.map(function (c) { return el('th', { scope: 'col', text: c }); }))),
      el('tbody', {}, rows.map(function (r) { return el('tr', {}, r.map(function (c, i) { return el(i ? 'td' : 'th', { scope: i ? null : 'row', text: c }); })); })));
  }

  /* Evolución ENTRE temporadas: una barra por temporada (cronológico). Completa = sólida, parcial = rayada, en curso = discontinua. */
  function chartA(v) {
    var host = $('m3fHsChartA'), m = NS.getHistoryMetric(S.metric), W = Math.max(280, host.clientWidth || 600), H = 250;
    var pad = { l: 44, r: 8, t: 24, b: 34 }, list = v.h.seasons.slice().reverse();
    var vals = list.map(function (s) { var x = s.overall ? s.overall[m.stat] : null; return x === undefined ? null : x; });
    var max = niceMax(Math.max.apply(null, vals.filter(function (x) { return x !== null; }).concat([0])), m.fmt === 'int');
    var plotW = W - pad.l - pad.r, plotH = H - pad.t - pad.b, slot = plotW / list.length, bw = Math.min(58, slot * 0.62);
    var label = m.label + ' por temporada: ' + list.map(function (s, i) { return short(s) + ' ' + NS.formatHistoryValue(m, vals[i]); }).join('; ') + '.';
    var root = chartRoot(host, W, H, label);
    root.appendChild(svg('defs', {}, [svg('pattern', { id: 'hsHatch', width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' },
      [svg('rect', { width: 7, height: 7, fill: 'rgba(168,117,255,.22)' }), svg('rect', { width: 3, height: 7, fill: '#a875ff' })])]));
    root.appendChild(frame(W, H, pad, max, m));
    var skip = slot < 46 ? 2 : 1;
    list.forEach(function (s, i) {
      var cx = pad.l + slot * i + slot / 2, x = cx - bw / 2, v0 = vals[i], c = s.status === 'current' ? 'provisional' : s.completeness;
      if (v0 === null) {
        root.appendChild(stext(cx, pad.t + plotH - 8, '—', { class: 'hs-nodata', 'text-anchor': 'middle' }));
      } else {
        var h = Math.max(v0 > 0 ? 2 : 0, plotH * (v0 / max)), y = pad.t + plotH - h;
        root.appendChild(svg('rect', { x: x, y: y, width: bw, height: h, rx: 4, class: 'hs-bar is-' + c, fill: c === 'complete' ? 'url(#hsGrad)' : c === 'partial' ? 'url(#hsHatch)' : 'rgba(168,117,255,.16)' },
          [(function () { var t = svg('title'); t.textContent = s.label + ': ' + NS.formatHistoryValue(m, v0) + ' · ' + NS.describeCoverage(s).label; return t; })()]));
        root.appendChild(stext(cx, y - 6, NS.formatHistoryValue(m, v0, true), { class: 'hs-val', 'text-anchor': 'middle' }));
      }
      if (i % skip === 0) root.appendChild(stext(cx, H - 12, short(s), { class: 'hs-x' + (S.sel === s.id ? ' is-sel' : ''), 'text-anchor': 'middle' }));
    });
    var defs = root.querySelector('defs');
    defs.appendChild(svg('linearGradient', { id: 'hsGrad', x1: 0, y1: 0, x2: 0, y2: 1 }, [svg('stop', { offset: '0%', 'stop-color': '#c9a8ff' }), svg('stop', { offset: '100%', 'stop-color': '#7d4ff0' })]));
    host.appendChild(srTable(list.map(function (s, i) { return [s.label, NS.formatHistoryValue(m, vals[i]), NS.describeCoverage(s).label]; }), { caption: m.label + ' por temporada', cols: ['Temporada', m.label, 'Registro'] }));
    $('m3fHsChartAT').textContent = m.label + ' por temporada';
  }

  /* Evolución DENTRO de la temporada seleccionada: acumulado (línea) o por periodo (barras). Los huecos no se unen con línea sólida. */
  function chartB(v) {
    var host = $('m3fHsChartB'), s = seasonById(S.sel), m = NS.getHistoryMetric(S.metric);
    $('m3fHsModeCum').setAttribute('aria-pressed', S.mode === 'cumulative' ? 'true' : 'false');
    $('m3fHsModePer').setAttribute('aria-pressed', S.mode === 'period' ? 'true' : 'false');
    if (!s) return fill(host);
    $('m3fHsChartBT').textContent = m.label + ' en ' + s.label + (S.mode === 'period' ? ' · por periodo' : ' · acumulado');
    var pts = NS.seasonSeries(s, S.metric, S.mode).filter(function (p) { return p.v !== null; });
    if (!pts.length) {
      return fill(host, el('p', { class: 'm3f-hs-none' }, icon('info'), el('span', { text: S.mode === 'period' && s.series.length > 1
        ? 'No hay intervalos consecutivos para ' + m.label.toLowerCase() + ' en esta temporada.'
        : 'Esta temporada no tiene instantáneas guardadas: no hay evolución que mostrar (no se inventa).' })));
    }
    var W = Math.max(280, host.clientWidth || 600), H = 250, pad = { l: 44, r: 12, t: 24, b: 34 }, plotW = W - pad.l - pad.r, plotH = H - pad.t - pad.b;
    var t0 = s.startedAt ? Date.parse(s.startedAt) : pts[0].t, t1 = s.status === 'current' || !s.endedAt ? Math.max(pts[pts.length - 1].t, t0 + 1) : Math.max(Date.parse(s.endedAt), pts[pts.length - 1].t);
    if (t1 <= t0) t1 = t0 + 86400000;
    var max = niceMax(Math.max.apply(null, pts.map(function (p) { return p.v; }).concat([0])), m.fmt === 'int');
    var X = function (t) { return pad.l + plotW * ((t - t0) / (t1 - t0)); }, Y = function (val) { return pad.t + plotH - plotH * (val / max); };
    var root = chartRoot(host, W, H, m.label + ' en ' + s.label + (S.mode === 'period' ? ' por periodo' : ' acumulado') + ': ' + pts.map(function (p) { return dshort(p.at) + ' ' + NS.formatHistoryValue(m, p.v); }).join('; ') + '.');
    root.appendChild(frame(W, H, pad, max, m));
    [t0, (t0 + t1) / 2, t1].forEach(function (t, i) { root.appendChild(stext(X(t), H - 12, dshort(new Date(t).toISOString()), { class: 'hs-x', 'text-anchor': i === 0 ? 'start' : i === 2 ? 'end' : 'middle' })); });
    var GAP = NS.HISTORY_DEFAULTS.maxGapMs, prev = null;
    if (S.mode === 'period') {
      var per = NS.seasonPeriods(s).filter(function (p) { return p[m.stat] !== null && p[m.stat] !== undefined; });
      per.forEach(function (p) {
        var xa = X(Date.parse(p.from)), xb = X(Date.parse(p.to)), w = Math.max(3, (xb - xa) - 3), val = p[m.stat], h = Math.max(val > 0 ? 2 : 0, plotH * (val / max));
        root.appendChild(svg('rect', { x: xb - w, y: pad.t + plotH - h, width: w, height: h, rx: 3, class: 'hs-bar is-' + (s.status === 'current' ? 'provisional' : 'complete'), fill: s.status === 'current' ? 'rgba(168,117,255,.3)' : '#a875ff' },
          [(function () { var t = svg('title'); t.textContent = dshort(p.from) + ' → ' + dshort(p.to) + ': ' + NS.formatHistoryValue(m, val); return t; })()]));
      });
    } else {
      pts.forEach(function (p) {
        if (prev) root.appendChild(svg('line', { x1: X(prev.t), y1: Y(prev.v), x2: X(p.t), y2: Y(p.v), class: p.t - prev.t > GAP ? 'hs-line is-gap' : 'hs-line' }));
        prev = p;
      });
      pts.forEach(function (p, i) {
        root.appendChild(svg('circle', { cx: X(p.t), cy: Y(p.v), r: 3.6, class: 'hs-dot' }, [(function () { var t = svg('title'); t.textContent = dshort(p.at) + ': ' + NS.formatHistoryValue(m, p.v); return t; })()]));
        if (i === pts.length - 1) root.appendChild(stext(Math.min(X(p.t), W - pad.r), Y(p.v) - 10, NS.formatHistoryValue(m, p.v, true), { class: 'hs-val', 'text-anchor': 'end' }));
      });
    }
    var hasGap = S.mode === 'cumulative' && pts.some(function (p, i) { return i && p.t - pts[i - 1].t > GAP; });
    host.appendChild(srTable(pts.map(function (p) { return [dshort(p.at), NS.formatHistoryValue(m, p.v)]; }), { caption: m.label + ' en ' + s.label, cols: ['Fecha', m.label] }));
    if (hasGap) host.appendChild(el('p', { class: 'm3f-help hs-gapnote', text: 'La línea discontinua marca un hueco de registros: no se sabe qué ocurrió entre esas instantáneas.' }));
  }
  function renderEvolution(v) {
    var tabs = $('m3fHsMetrics'); fill(tabs);
    NS.HISTORY_METRICS.forEach(function (m, i) {
      var on = m.id === S.metric;
      tabs.appendChild(el('button', { type: 'button', role: 'tab', id: 'm3fHsTab-' + m.id, class: 'm3f-tab' + (on ? ' is-on' : ''), 'aria-selected': on ? 'true' : 'false', tabindex: on ? '0' : '-1',
        onclick: function () { setMetric(m.id); },
        onkeydown: function (e) {
          var k = e.key, n = NS.HISTORY_METRICS.length, j = k === 'ArrowRight' ? (i + 1) % n : k === 'ArrowLeft' ? (i + n - 1) % n : k === 'Home' ? 0 : k === 'End' ? n - 1 : -1;
          if (j < 0) return; e.preventDefault(); setMetric(NS.HISTORY_METRICS[j].id); var t = $('m3fHsTab-' + NS.HISTORY_METRICS[j].id); if (t) t.focus();
        } }, m.short));
    });
    chartA(v); chartB(v);
  }
  function setMetric(id) {
    S.metric = id; try { localStorage.setItem('m3f:historial:metric', id); } catch (e) { /* sin almacenamiento */ }
    var v = view(); if (v.h && v.showData) renderEvolution(v);
    announce('Gráficas de ' + NS.getHistoryMetric(id).label);
  }

  /* ---------- Comparación entre temporadas ---------- */
  function diffText(m, row) {
    if (row.diff === null) return '—';
    if (row.tone === 'flat') return 'Sin cambio';
    var sign = row.diff > 0 ? '+' : '−', a = Math.abs(row.diff);
    var base = m.fmt === 'kd' ? F.dec(a, 2) : m.fmt === 'pct' ? F.dec(a, 1) + ' pp' : m.fmt === 'time' ? F.time(a) : F.int(a);
    return sign + base + (row.pct !== null && m.kind === 'total' ? ' (' + (row.pct > 0 ? '+' : '−') + F.dec(Math.abs(row.pct), 0) + ' %)' : '');
  }
  function seasonSelect(id, cur, label) {
    var sel = el('select', { id: id, class: 'm3f-input m3f-select', onchange: function (e) {
      if (id === 'm3fHsCmpA') S.cmpA = e.target.value; else S.cmpB = e.target.value;
      renderCompare(view());
    } });
    S.h.seasons.forEach(function (s) { sel.appendChild(el('option', { value: s.id, text: s.label + (s.status === 'current' ? ' (en curso)' : ''), selected: s.id === cur ? true : null })); });
    return el('label', { class: 'm3f-rk-field', for: id }, el('span', { class: 'm3f-label', text: label }), sel);
  }
  function renderCompare(v) {
    var box = $('m3fHsCompare'), list = v.h.seasons;
    if (list.length < 2) {
      return fill(box, el('h2', { class: 'm3f-card-title', id: 'm3fHsCmpT', text: 'Comparar temporadas' }),
        el('p', { class: 'm3f-hs-none' }, icon('info'), el('span', { text: 'Necesitas al menos dos temporadas registradas para compararlas.' })));
    }
    var A = seasonById(S.cmpA), B = seasonById(S.cmpB);
    var c = NS.compareSeasons(A, B);
    var table = el('table', { class: 'm3f-hs-table' },
      el('caption', { class: 'm3f-sr', text: 'Comparación de ' + B.label + ' respecto a ' + A.label }),
      el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: 'Métrica' }), el('th', { scope: 'col', class: 'is-num', text: short(A) }), el('th', { scope: 'col', class: 'is-num', text: short(B) }), el('th', { scope: 'col', class: 'is-num', text: 'Diferencia' }))),
      el('tbody', {}, c.rows.map(function (r) {
        var m = r.metric;
        return el('tr', {},
          el('th', { scope: 'row', text: m.label }),
          el('td', { class: 'is-num' + (r.a === null ? ' is-absent' : ''), text: NS.formatHistoryValue(m, r.a) }),
          el('td', { class: 'is-num' + (r.b === null ? ' is-absent' : ''), text: NS.formatHistoryValue(m, r.b) }),
          el('td', { class: 'is-num m3f-hs-diff is-' + r.tone }, r.tone === 'good' || r.tone === 'bad' || r.tone === 'neutral' ? icon(r.diff > 0 ? 'up' : 'down') : null, el('span', { text: diffText(m, r) })));
      })));
    fill(box,
      el('h2', { class: 'm3f-card-title', id: 'm3fHsCmpT', text: 'Comparar temporadas' }),
      el('div', { class: 'm3f-hs-cmp-pick' }, seasonSelect('m3fHsCmpA', S.cmpA, 'Temporada A'), el('span', { class: 'm3f-hs-vs', 'aria-hidden': 'true', text: '→' }), seasonSelect('m3fHsCmpB', S.cmpB, 'Temporada B')),
      A.id === B.id ? el('p', { class: 'm3f-hs-none' }, icon('info'), el('span', { text: 'Elige dos temporadas distintas.' })) : [
        el('p', { class: 'm3f-help', text: 'Cambios de ' + B.label + ' respecto a ' + A.label + '.' + (c.daysA && c.daysB ? ' Duración: ' + c.daysA + ' y ' + c.daysB + ' días.' : ' La duración de alguna temporada no está disponible.') }),
        c.warnings.length ? el('ul', { class: 'm3f-hs-warns' }, c.warnings.map(function (w) { return el('li', {}, icon('info'), el('span', { text: w.text })); })) : null,
        el('div', { class: 'm3f-hs-tablewrap' }, table),
        c.missing ? el('p', { class: 'm3f-help', text: '«—» indica un dato ausente en esa temporada: no se cuenta como cero ni se compara.' }) : null]);
  }

  /* ---------- Estados sin datos ---------- */
  function skeleton() {
    return [1, 2, 3].map(function () { return el('div', { class: 'm3f-hs-card is-skel', 'aria-hidden': 'true' }, el('span', { class: 'm3f-skel s-name' }), el('span', { class: 'm3f-skel s-line' }), el('span', { class: 'm3f-skel s-grid' })); });
  }
  function renderState(v) {
    var st = $('m3fHsState'); st.className = 'm3f-hs-state';
    if (v.access === 'loading') { st.className += ' is-loading'; return fill(st, el('div', { class: 'm3f-hs-grid' }, skeleton()), el('p', { class: 'm3f-sr', text: 'Cargando historial…' })); }
    var msg;
    if (v.access === 'none') msg = { ico: 'link', t: 'Aún no hay cuenta vinculada', d: 'Vincula tu cuenta de Epic en Mi carrera. Cuando tus estadísticas se sincronicen, tu temporada en curso empezará a registrarse aquí.' + (isSynthetic(v) ? ' (En TEST la vinculación es simulada.)' : ''), cta: true };
    else if (v.access === 'private') msg = { ico: 'lock', t: 'Estadísticas privadas', d: 'No se pueden registrar temporadas mientras tus estadísticas de Fortnite sean privadas. Hazlas públicas y actualiza.' };
    else if (v.access === 'empty') msg = { ico: 'spark', t: 'Tu historial empieza aquí', d: 'Todavía no hay temporadas registradas. La temporada en curso aparecerá con tu primera sincronización y se guardará cuando termine. GEO ARMY no reconstruye temporadas anteriores.' };
    else if (v.access === 'syncing') msg = { ico: 'sync', t: 'Sincronizando…', d: 'Estamos obteniendo tu primera sincronización.' };
    else msg = { ico: 'alert', t: 'No se pudo cargar el historial', d: (v.h && v.h.sync.error ? v.h.sync.error.message : S.error) || 'El servicio no respondió.' };
    fill(st, el('div', { class: 'm3f-empty' }, icon(msg.ico), el('strong', { text: msg.t }), el('span', { text: msg.d }),
      msg.cta ? el('a', { class: 'm3f-btn m3f-btn-primary', href: 'mi-carrera.html', text: 'Ir a Mi carrera' }) : null));
  }

  /* ---------- Render ---------- */
  function renderResults(v) {
    var data = !!v.h && v.showData;
    ['m3fHsList', 'm3fHsDetail', 'm3fHsEvo', 'm3fHsCompare'].forEach(function (id) { $(id).hidden = !data; });
    $('m3fHsState').hidden = data;
    $('m3fHsResults').classList.toggle('is-dim', data && (v.access === 'error' || v.access === 'stale'));
    if (data) { ensureSelection(); renderList(v); renderDetail(v); renderEvolution(v); renderCompare(v); fill($('m3fHsState')); }
    else renderState(v);
  }
  var STATIC_RULES = [
    'La temporada en curso sale del mismo origen que Mi carrera (Fortnite-API.com, estadísticas de temporada). Las temporadas cerradas las guarda GEO ARMY al terminar cada una: la API solo ofrece «temporada» e «histórico».',
    'Nunca se presenta un acumulado histórico como si fuera de una temporada, ni se reconstruyen temporadas anteriores: si no hay registro, no hay temporada.',
    'Completo: registro propio desde el inicio hasta el cierre. Parcial: faltan registros (cuenta vinculada tras el inicio, instantáneas perdidas o descartadas). Provisional: temporada en curso.',
    'Un dato ausente («—») no es un cero. Si falta algún dato, esa temporada no entra en la comparación de ese dato.',
    'Los récords son el mejor intervalo entre dos instantáneas consecutivas (hasta 8 días). Las fechas pueden no estar disponibles.',
    'Cerrar una temporada no genera recompensas, XP, G-Coins ni V-Bucks.'
  ];
  function render() {
    var v = view();
    renderHero(v); renderBanner(v); renderMeta(v); renderControls(v); renderResults(v);
    fill($('m3fHsRules'), STATIC_RULES.map(function (l) { return el('li', { text: l }); }));
    $('m3fHsFine').textContent = (v.h && v.h.synthetic || (!v.h && isSynthetic(v)) ? 'Todos los datos de esta página son sintéticos (TEST): las temporadas, fechas y cifras no existen ni corresponden a ninguna cuenta real. ' : '')
      + 'Solo se usan estadísticas que proporciona Fortnite-API.com (victorias, eliminaciones, partidas, muertes, K/D, % de victorias y tiempo jugado) y el registro propio de GEO ARMY. No hay recompensas, XP ni monedas asociadas.';
    document.dispatchEvent(new CustomEvent('m3f:history-updated'));
  }

  /* ---------- Carga ---------- */
  function load(refresh) {
    if (!adapter || typeof adapter.getHistory !== 'function') { S.error = 'No hay ningún origen de datos configurado.'; S.busy = false; return render(); }
    var id = ++S.req, call = refresh === true && typeof adapter.refreshHistory === 'function' ? adapter.refreshHistory : adapter.getHistory;
    S.busy = true; S.error = ''; render();
    var p; try { p = call.call(adapter); } catch (e) { p = Promise.reject(e); }
    p.then(function (raw) {
      if (id !== S.req) return;
      var first = !S.h;
      S.busy = false; S.error = ''; S.h = NS.normalizeHistory(raw); render();
      announce(first ? 'Historial cargado.' : 'Historial actualizado.');
    }).catch(function (e) {
      if (id !== S.req) return;
      S.busy = false; S.error = (e && e.message) || 'Error desconocido.'; render(); announce('Error al cargar el historial');
    });
  }

  $('m3fHsRefresh').addEventListener('click', function () { load(true); });
  $('m3fHsModeCum').addEventListener('click', function () { S.mode = 'cumulative'; var v = view(); if (v.h && v.showData) chartB(v); });
  $('m3fHsModePer').addEventListener('click', function () { S.mode = 'period'; var v = view(); if (v.h && v.showData) chartB(v); });
  var rt = null;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { var v = view(); if (v.h && v.showData) { chartA(v); chartB(v); } }, 150); });

  window.GeoArmyHistorial = { reload: function () { load(false); }, render: render, announce: announce };
  load(false);
})();

/* INFINITE / Graphite Evolution — presentación OWNER de Historial, 2026-12-05 */
(function(){'use strict';const root=document.querySelector('.m3f-seccion--historial'),main=document.querySelector('.m3f-historial'),$=id=>document.getElementById(id);if(!root||!main||document.body.classList.contains('gaf-graphite')||["m3fHero","m3fChips","m3fHsRefresh","m3fHsList","m3fHsListT","m3fHsClosedT","m3fHsClosed","m3fHsEvo","m3fHsChartA","m3fHsChartB","m3fHsCompare"].some(id=>!$(id))||!$('m3fHsChartA').closest('figure')||!$('m3fHsChartB').closest('figure')||!$('m3fHsEvo').querySelector('.m3f-hs-evo-head')||!$('m3fHsEvo').querySelector('.m3f-hs-legend-chart'))return;
const N=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
  const icons={globe:'M3 12h18 M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 3c5 5 5 13 0 18-5-5-5-13 0-18',chart:'M4 19V5 M4 19h16 M8 15l4-5 4 3 4-7',trophy:'M8 3h8v6a4 4 0 0 1-8 0V3 M8 5H4v2a4 4 0 0 0 4 4 M16 5h4v2a4 4 0 0 1-4 4 M12 13v5 M7 21h10 M9 18h6',history:'M3 12a9 9 0 1 1 3 7 M3 5v7h7 M12 7v5l4 2',spark:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',target:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8',swords:'M4 3l5 1 11 12-4 4L4 9z M14 10l6-6V3l-5 1-4 5 M3 21l5-5 M3 14l7 7',layers:'M12 3l9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5',lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3',back:'M19 12H5 M12 5l-7 7 7 7',crosshair:'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16 M12 2v6 M12 16v6 M2 12h6 M16 12h6',game:'M3 7h18v12H3z M7 11v4 M5 13h4 M16 12h.1 M19 15h.1',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 6v6l4 2',percent:'M5 19 19 5 M7 4a3 3 0 1 0 0 6 3 3 0 1 0 0-6 M17 14a3 3 0 1 0 0 6 3 3 0 1 0 0-6',user:'M12 4a3 3 0 1 0 0 6 3 3 0 1 0 0-6 M5 21v-2a7 7 0 0 1 14 0v2',settings:'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M5.6 18.4l2.1-2.1 M16.3 7.7l2.1-2.1 M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8',menu:'M4 6h16 M4 12h16 M4 18h16'};
  function ico(key){const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('class','gaf-icon');p.setAttribute('d',icons[key]||icons.chart);s.append(p);return s;}
  const items=[['Escenario','globe','index.html','#a9c4e2'],['Mi carrera','chart','mi-carrera.html','#83c9ff'],['Ranking','trophy','ranking.html','#f7ce68'],['Historial','history','historial.html','#b9a4ff'],['Espíritus','spark','espiritus.html','#57e0ce'],['Misiones','target',null,'#86efac'],['Competencias','swords',null,'#ff9c91'],['Colecciones','layers',null,'#ffb58d']];
  function navitem(item,short){const [label,key,url,color]=item,a=N(url?'a':'span','gaf-navitem'+(label==='Historial'?' gaf-selected':''));a.style.setProperty('--item',color);if(url){a.href='https://geoarmy.tv/mundo-03/'+url;a.target='_top';if(label==='Historial')a.setAttribute('aria-current','page');}else{a.setAttribute('aria-disabled','true');a.title='Próximamente';}a.append(ico(key),N('span','',short||label));if(!url)a.append(ico('lock'));return a;}
  

const style=N('style');style.id='gaf-history-graphite-css';style.textContent="body.gaf-graphite{color-scheme:dark;margin:0;background:#0b111b;color:#f1f4f8;font:14px/1.45 Inter,system-ui,sans-serif;overflow-x:hidden}\n.gaf-graphite *{box-sizing:border-box}\n.gaf-graphite .m3f-world{--bg:#0b111b;--nav:#101725;--surface:#172233;--line:#2c3b50;--text:#f1f4f8;--muted:#aab8cd;position:relative;overflow:visible;min-height:100vh;height:auto;display:block;background:var(--bg);padding-left:216px}\n.gaf-graphite .v3-stars{display:none}\n.gaf-graphite .gaf-icon{width:19px;height:19px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}\n.gaf-graphite .gaf-nav{position:fixed;inset:0 auto 0 0;width:216px;z-index:20;display:flex;flex-direction:column;gap:22px;padding:23px 14px;background:#101725;border-right:1px solid #2c3b50;overflow:auto}\n.gaf-graphite .gaf-brand{display:flex;align-items:center;gap:10px;padding:0 8px;color:#f1f4f8;text-decoration:none}\n.gaf-graphite .gaf-brand img{width:38px;height:38px;object-fit:contain}\n.gaf-graphite .gaf-brand strong,.gaf-graphite .gaf-brand small{display:block;line-height:1.3}\n.gaf-graphite .gaf-brand small{font-size:10px;letter-spacing:.06em;color:#9fb4ca;margin-top:3px}\n.gaf-graphite .gaf-navlabel{padding:0 10px 8px;font-size:10px;color:#9baac0;letter-spacing:.12em;font-weight:700}\n.gaf-graphite .gaf-navitem{display:flex;align-items:center;gap:10px;padding:11px 10px;margin:2px 0;border-radius:7px;min-height:42px;text-decoration:none;color:#b9c7d8;font-size:13px;font-weight:600;white-space:nowrap}\n.gaf-graphite .gaf-navitem svg{color:var(--item,#8ca9c4)}\n.gaf-graphite .gaf-navitem[aria-disabled=true]{color:#8997ab;cursor:default}\n.gaf-graphite .gaf-navitem[aria-disabled=true] svg:last-child{width:13px;height:13px;margin-left:auto}\n.gaf-graphite .gaf-navitem.gaf-selected{background:#302a43;color:#b9a4ff;box-shadow:inset 3px 0 #b9a4ff}\n.gaf-graphite a.gaf-navitem:hover{background:#1b293a;color:#fff}\n.gaf-graphite .gaf-navfoot{margin-top:auto;border-top:1px solid #2c3b50;padding-top:10px}\n.gaf-graphite .gaf-mobile{display:none}\n.gaf-graphite .m3f-world .v3-nav{position:relative;inset:auto;transform:none;width:100%;height:auto;min-height:58px;background:#101725;border:0;border-bottom:1px solid #2c3b50;box-shadow:none;backdrop-filter:none;z-index:5}\n.gaf-graphite .v3-nav-inner{max-width:none;min-height:58px;padding:8px 24px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}\n.gaf-graphite .v3-logo{color:#f1f4f8;font:700 14px Inter,system-ui,sans-serif;text-decoration:none}\n.gaf-graphite .v3-logo-mark img{height:30px;width:30px;object-fit:contain}\n.gaf-graphite .v3-wordmark{font:700 13px Inter,system-ui,sans-serif;letter-spacing:.06em}\n.gaf-graphite .v3-auth{display:flex;flex-wrap:wrap;gap:6px;align-items:center}\n.gaf-graphite .v3-join-btn{background:#182333;border:1px solid #33445a;border-radius:6px;padding:7px 9px;min-height:34px;color:#cedbec!important;box-shadow:none;font:600 11px Inter,system-ui,sans-serif;text-decoration:none;white-space:nowrap}\n\n\n.gaf-graphite .m3f-historial{--c:#b9a4ff;--c-rgb:185,164,255;--c-soft:#d9ceff;--priv:#d9ceff;--panel:#172233;--line:#2c3b50;--txt:#f1f4f8;--dim:#aab8cd;display:block;position:relative;width:100%;max-width:1480px;margin:0 auto;padding:24px 28px 36px;min-width:0}\n.gaf-graphite .m3f-toprow{margin-bottom:8px}\n.gaf-graphite .m3f-back{background:none;border:0;box-shadow:none;backdrop-filter:none;padding:0;color:#aab8cd;min-height:30px;font:600 12px Inter,system-ui,sans-serif}\n.gaf-graphite .m3f-hero{background:none;border:0;box-shadow:none;padding:0;margin:0 0 17px;gap:12px;align-items:center}\n.gaf-graphite .m3f-hero-id{gap:10px}\n.gaf-graphite .m3f-avatar-trophy{width:42px;height:42px;border-radius:9px;background:#302a43;border:1px solid #615281;color:#b9a4ff;box-shadow:none}\n.gaf-graphite .m3f-avatar-trophy svg{width:25px;height:25px}\n.gaf-graphite .m3f-eyebrow{font:700 10px Inter,system-ui,sans-serif;color:#b9a4ff;letter-spacing:.12em;margin:0 0 5px}\n.gaf-graphite .m3f-hero-title{font:750 32px/1.1 Inter,system-ui,sans-serif;letter-spacing:-.045em;color:#f1f4f8}\n.gaf-graphite .m3f-hero .m3f-account{font:400 12px/1.45 Inter,system-ui,sans-serif;color:#aab8cd;letter-spacing:0;margin:5px 0 0}\n.gaf-graphite .gaf-heroactions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}\n.gaf-graphite .m3f-chips{justify-content:flex-start;gap:5px}\n.gaf-graphite .m3f-chip{font:600 11px/1.3 Inter,system-ui,sans-serif;letter-spacing:0;border-radius:5px;padding:4px 6px;white-space:normal;max-width:100%}\n.gaf-graphite .m3f-banner{background:#162334;border-radius:8px;margin:0 0 12px;padding:11px 13px}\n.gaf-graphite .m3f-card,.gaf-graphite .m3f-hs-card,.gaf-graphite .gaf-history-panel{background:#172233;border:1px solid #2c3b50;border-radius:10px;box-shadow:none;min-width:0;padding:16px}\n.gaf-graphite .m3f-btn{min-height:40px;border-radius:7px;padding:8px 12px;font:650 12px Inter,system-ui,sans-serif;letter-spacing:0;box-shadow:none;text-decoration:none}\n.gaf-graphite .m3f-btn-ghost{background:#202e40;border-color:#3a4d63;color:#edf5ff}\n.gaf-graphite .m3f-btn-primary{background:#b9a4ff;color:#171123;border-color:#b9a4ff;box-shadow:none}\n.gaf-graphite .m3f-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 0 12px}\n.gaf-graphite .m3f-kpi{grid-column:auto;background:#172233;border:1px solid #2c3b50;border-radius:8px;padding:11px 13px;gap:5px;box-shadow:none;min-width:0}\n.gaf-graphite .m3f-kpi::before{display:none}\n.gaf-graphite .m3f-kpi-label{font:600 11px/1.2 Inter,system-ui,sans-serif;color:#aab8cd;letter-spacing:0;text-transform:none}\n.gaf-graphite .m3f-kpi-value{font:730 21px/1.15 Inter,system-ui,sans-serif;letter-spacing:-.035em;color:#b9a4ff;font-variant-numeric:tabular-nums;text-shadow:none;overflow-wrap:anywhere}\n.gaf-graphite .m3f-kpi:nth-child(2) .m3f-kpi-value{color:#57e0ce}\n.gaf-graphite .m3f-kpi:nth-child(3) .m3f-kpi-value{color:#83c9ff}\n.gaf-graphite .m3f-kpi:nth-child(4) .m3f-kpi-value{color:#acbbd1}\n.gaf-graphite .m3f-kpi-date .m3f-kpi-value{font-size:clamp(13px,1.35vw,19px)}\n.gaf-graphite .m3f-kpi.is-empty .m3f-kpi-value{color:#aab8cd}\n.gaf-graphite .m3f-kpi-sub{font-size:11px}\n.gaf-graphite .m3f-hs-bar{margin:0 0 14px;gap:8px}\n.gaf-graphite .m3f-hs-legend{font-size:11px;gap:6px 12px}\n.gaf-graphite .m3f-hs-dot{box-shadow:none}\n.gaf-graphite .m3f-hs-results{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);grid-template-areas:\"current current\" \"chartA detail\" \"chartB compare\" \"closed closed\";gap:14px;align-items:start;margin:0}\n.gaf-graphite #m3fHsList,.gaf-graphite #m3fHsEvo,.gaf-graphite .m3f-hs-charts{display:contents}\n.gaf-graphite #m3fHsCurrent{grid-area:current;min-width:0}\n.gaf-graphite .gaf-history-closed{grid-area:closed}\n.gaf-graphite .gaf-history-chartA{grid-area:chartA}\n.gaf-graphite .gaf-history-chartB{grid-area:chartB}\n.gaf-graphite #m3fHsDetail{grid-area:detail}\n.gaf-graphite #m3fHsCompare{grid-area:compare}\n.gaf-graphite #m3fHsState{grid-column:1/-1;grid-row:auto}\n.gaf-graphite .m3f-sec-title,.gaf-graphite .m3f-card-title{font:680 17px/1.25 Inter,system-ui,sans-serif;color:#f1f4f8;letter-spacing:-.02em;text-transform:none}\n.gaf-graphite .m3f-hs-sub{font:650 13px/1.3 Inter,system-ui,sans-serif;letter-spacing:0;text-transform:none;color:#c7d3e4;margin:14px 0 10px}\n.gaf-graphite .m3f-hs-card.is-current{background:radial-gradient(ellipse at 100% 0%,#342e49,transparent 70%),#182638;border:1px solid #4c4266;border-left:3px solid #b9a4ff;box-shadow:none}\n.gaf-graphite .m3f-hs-card.is-selected{border-color:#b9a4ff;box-shadow:none}\n.gaf-graphite .m3f-hs-card-title{font:750 20px/1.2 Inter,system-ui,sans-serif;color:#f1f4f8;letter-spacing:-.02em}\n.gaf-graphite .m3f-hs-status,.gaf-graphite .m3f-hs-cover{border-radius:5px;letter-spacing:0;font:600 10px/1.35 Inter,system-ui,sans-serif;text-transform:none;padding:4px 7px}\n.gaf-graphite .m3f-hs-status.is-current{background:#393050;color:#d9ceff;border:1px solid #64568a}\n.gaf-graphite .m3f-hs-dates{font-size:12px}\n.gaf-graphite .m3f-hs-stats{grid-template-columns:repeat(auto-fit,minmax(min(100%,85px),1fr));gap:8px}\n.gaf-graphite .m3f-hs-card.is-current .m3f-hs-stats{grid-template-columns:repeat(7,minmax(0,1fr))}\n.gaf-graphite .m3f-hs-stats>div{min-width:0;border:1px solid #35465a;border-radius:7px;padding:10px 9px;background:#172233}\n.gaf-graphite .m3f-hs-stats dt{font:500 11px/1.3 Inter,system-ui,sans-serif;color:#aab8cd;letter-spacing:0;text-transform:none;overflow-wrap:anywhere}\n.gaf-graphite .m3f-hs-stats dd,.gaf-graphite .m3f-hs-card.is-current .m3f-hs-stats dd{font:750 clamp(17px,1.8vw,25px)/1.2 Inter,system-ui,sans-serif;letter-spacing:-.04em;font-variant-numeric:tabular-nums;white-space:normal;overflow-wrap:anywhere}\n.gaf-graphite .m3f-hs-stats>div:nth-child(1) dd{color:#f7ce68}\n.gaf-graphite .m3f-hs-stats>div:nth-child(2) dd{color:#ff9c91}\n.gaf-graphite .m3f-hs-stats>div:nth-child(3) dd{color:#83c9ff}\n.gaf-graphite .m3f-hs-stats>div:nth-child(4) dd{color:#ffb58d}\n.gaf-graphite .m3f-hs-stats>div:nth-child(5) dd{color:#b9a4ff}\n.gaf-graphite .m3f-hs-stats>div:nth-child(6) dd{color:#57e0ce}\n.gaf-graphite .m3f-hs-stats>div:nth-child(7) dd{color:#acbbd1}\n.gaf-graphite .m3f-hs-stats>div.is-absent dd{color:#aab8cd;font-weight:500}\n.gaf-graphite .m3f-hs-pick[aria-pressed=true]{background:#393050;color:#d9ceff;border-color:#64568a}\n.gaf-graphite .m3f-hs-covernote{border-radius:7px;font-size:12px;padding:9px}\n.gaf-graphite .m3f-hs-dl{gap:9px;grid-template-columns:repeat(2,minmax(0,1fr))}\n.gaf-graphite .m3f-hs-dl dt{font:500 11px Inter,system-ui,sans-serif;letter-spacing:0;text-transform:none}\n.gaf-graphite .m3f-hs-dl dd{font:600 12px Inter,system-ui,sans-serif;overflow-wrap:anywhere}\n.gaf-graphite .m3f-hs-records{grid-template-columns:1fr;gap:0}\n.gaf-graphite .m3f-hs-record,.gaf-graphite .m3f-hs-record.is-top{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;border:0;border-bottom:1px solid #2c3b50;border-radius:0;background:none;box-shadow:none;padding:10px 0}\n.gaf-graphite .m3f-hs-record-label{font:600 12px/1.4 Inter,system-ui,sans-serif;letter-spacing:0;text-transform:none;color:#e1e9f3;overflow-wrap:anywhere}\n.gaf-graphite .m3f-hs-record-value,.gaf-graphite .m3f-hs-record.is-top .m3f-hs-record-value{font:750 22px/1.15 Inter,system-ui,sans-serif;color:#b9a4ff;text-shadow:none;max-width:100%;overflow-wrap:anywhere}\n.gaf-graphite .m3f-hs-record-when{font-size:11px;grid-column:1}\n.gaf-graphite .m3f-hs-record .m3f-hs-star{grid-column:1/-1;justify-self:start}\n.gaf-graphite .m3f-hs-evo-head{display:block;margin:0 0 10px}\n.gaf-graphite .m3f-hs-evo-head .m3f-card-title{margin-bottom:10px}\n.gaf-graphite .m3f-hs-metrics{display:flex;flex-wrap:wrap;gap:5px;padding:0;background:none;border:0;width:100%}\n.gaf-graphite .m3f-hs-metrics .m3f-tab{font:600 11px/1.2 Inter,system-ui,sans-serif;min-height:37px;padding:6px 9px;border:1px solid #35465a;border-radius:6px;background:#111b29;color:#c5d0df;flex:0 1 auto}\n.gaf-graphite .m3f-hs-metrics .m3f-tab.is-on,.gaf-graphite .m3f-hs-segbtn[aria-pressed=true]{background:#393050;color:#d9ceff;border-color:#64568a;box-shadow:none}\n.gaf-graphite .m3f-hs-chart{background:none;border:0;border-radius:0;margin:0;padding:0;min-width:0}\n.gaf-graphite .m3f-hs-chart figcaption{font:650 13px/1.3 Inter,system-ui,sans-serif;margin:0 0 8px}\n.gaf-graphite .m3f-hs-seg{background:#111b29;border:1px solid #35465a;border-radius:6px}\n.gaf-graphite .m3f-hs-segbtn{border-radius:5px;font:600 11px Inter,system-ui,sans-serif}\n.gaf-graphite .hs-grid{stroke:#2c3b50}.gaf-graphite .hs-axis{stroke:#48576c}\n.gaf-graphite .hs-tick,.gaf-graphite .hs-x{fill:#aab8cd}.gaf-graphite .hs-line{stroke:#b9a4ff}.gaf-graphite .hs-dot{stroke:#b9a4ff;fill:#172233}\n.gaf-graphite .m3f-input{width:100%;min-width:0;background-color:#101725;border:1px solid #3a4d63;border-radius:7px;font:600 12px Inter,system-ui,sans-serif;color:#eaf2ff;min-height:39px}\n.gaf-graphite .m3f-hs-cmp-pick{gap:8px}\n.gaf-graphite .m3f-hs-cmp-pick .m3f-rk-field{min-width:0;flex:1 1 120px}\n.gaf-graphite .m3f-hs-tablewrap{overflow-x:auto;max-width:100%;overscroll-behavior-inline:contain}\n.gaf-graphite .m3f-hs-table{font:600 12px Inter,system-ui,sans-serif}\n.gaf-graphite .m3f-hs-table th,.gaf-graphite .m3f-hs-table td{padding:10px 8px;border-bottom:1px solid #2c3b50}\n.gaf-graphite .m3f-hs-table thead th{background:#111b29;font:700 10px Inter,system-ui,sans-serif;letter-spacing:0}\n.gaf-graphite .m3f-hs-table tbody tr:nth-child(even){background:#1b283a}\n.gaf-graphite .m3f-hs-table tbody th:nth-child(1){color:var(--metric,#eaf2ff)}\n.gaf-graphite .m3f-hs-table td.is-absent{color:#aab8cd}\n.gaf-graphite .m3f-hs-diff.is-good{color:#86efac}.gaf-graphite .m3f-hs-diff.is-bad{color:#ff9c91}\n.gaf-graphite .m3f-hs-none,.gaf-graphite .m3f-empty{background:#172233;border:1px solid #2c3b50;border-radius:8px}\n.gaf-graphite .m3f-skel{animation:none;background:#2a394c}\n.gaf-graphite .m3f-rk-rules{margin-top:18px}\n.gaf-graphite .m3f-rk-rules details{padding:12px 14px;border:1px solid #2c3b50;border-radius:8px;background:#141e2d}\n.gaf-graphite .m3f-rk-rules summary{min-height:20px;color:#d9e3f0;font-size:12px}\n.gaf-graphite .m3f-fineprint{font-size:11px;color:#aab8cd}\n.gaf-graphite :is(a,button,summary,input,select,[tabindex]):focus-visible{outline:2px solid #b9a4ff;outline-offset:2px}\n@media(max-width:1100px){.gaf-graphite .m3f-hs-results{grid-template-columns:minmax(0,1fr);grid-template-areas:\"current\" \"chartA\" \"detail\" \"chartB\" \"compare\" \"closed\"}.gaf-graphite .m3f-hs-card.is-current .m3f-hs-stats{grid-template-columns:repeat(4,minmax(0,1fr))}}\n@media(max-width:760px){.gaf-graphite .m3f-historial{padding:16px 14px 92px}.gaf-graphite .m3f-hero-title{font-size:29px}.gaf-graphite .m3f-hero-id{flex:1 1 100%}.gaf-graphite .gaf-heroactions{justify-content:space-between;width:100%}.gaf-graphite .m3f-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.gaf-graphite .m3f-kpi-date .m3f-kpi-value{font-size:15px}.gaf-graphite .m3f-hs-results{gap:10px}.gaf-graphite .m3f-card,.gaf-graphite .m3f-hs-card,.gaf-graphite .gaf-history-panel{padding:12px}.gaf-graphite .m3f-hs-card.is-current .m3f-hs-stats,.gaf-graphite .m3f-hs-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.gaf-graphite .m3f-hs-metrics .m3f-tab{flex:1 1 calc(33.33% - 5px);min-height:42px}.gaf-graphite .m3f-hs-record-value{font-size:20px}.gaf-graphite .m3f-hs-table{min-width:300px;table-layout:auto}.gaf-graphite .m3f-hs-table th,.gaf-graphite .m3f-hs-table td{padding:9px 5px;font-size:11px;overflow-wrap:normal}.gaf-graphite .m3f-hs-table .is-num{white-space:nowrap}.gaf-graphite .m3f-hs-table th:nth-child(n){width:auto}.gaf-graphite .m3f-hs-legend{display:flex;flex-wrap:wrap}.gaf-graphite .m3f-hs-legend li{flex-wrap:wrap}}\n@media(max-width:360px){.gaf-graphite .m3f-historial{padding-inline:10px}}\n.gaf-graphite [hidden]{display:none!important}\n@media(max-width:760px){.gaf-graphite .m3f-world{padding-left:0}.gaf-graphite .gaf-nav{display:none}.gaf-graphite .v3-nav-inner{padding:8px 14px}.gaf-graphite .v3-auth{gap:4px}.gaf-graphite .v3-join-btn{font-size:10px;padding:6px}.gaf-graphite .gaf-mobile{display:flex;align-items:stretch;justify-content:space-around;position:fixed;inset:auto 0 0;z-index:30;background:#101725;border-top:1px solid #2c3b50;padding:5px 2px max(5px,env(safe-area-inset-bottom));gap:1px}.gaf-graphite .gaf-mobile>.gaf-navitem,.gaf-graphite .gaf-mobile summary{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:0;flex:1;font-size:10px;min-height:46px;margin:0;padding:4px 2px;box-shadow:none}.gaf-graphite .gaf-mobile details{flex:1;min-width:0;position:static}.gaf-graphite .gaf-mobile summary{cursor:pointer;color:#b9c7d8;list-style:none}.gaf-graphite .gaf-mobile summary::-webkit-details-marker{display:none}.gaf-graphite .gaf-morelist{position:absolute;bottom:100%;right:6px;min-width:190px;background:#172233;border:1px solid #3a4b63;border-radius:9px;padding:6px;box-shadow:0 10px 30px #0006}}\n@media(prefers-reduced-motion:reduce){.gaf-graphite .m3f-btn,.gaf-graphite .m3f-tab,.gaf-graphite .m3f-hs-results{transition:none;animation:none}}\n";
document.head.append(style);document.body.classList.add('gaf-graphite');
  const sidebar=N('nav','gaf-nav');sidebar.setAttribute('aria-label','Secciones de Fortnite Infinite');
  const brand=N('a','gaf-brand');brand.href='https://geoarmy.tv/mundo-03/index.html';brand.target='_top';const img=N('img');img.src='https://geoarmy.tv/logo.png';img.alt='';const brandtext=N('div');brandtext.append(N('strong','','GEO ARMY'),N('small','','FORTNITE INFINITE'));brand.append(img,brandtext);sidebar.append(brand);
  const navlist=N('div');navlist.append(N('div','gaf-navlabel','MUNDO 03'));items.forEach(x=>navlist.append(navitem(x)));sidebar.append(navlist);const foot=N('div','gaf-navfoot'),back=N('a','gaf-navitem');back.href='https://geoarmy.tv/#inicio';back.target='_top';back.append(ico('back'),N('span','','Volver al universo'));foot.append(back);sidebar.append(foot);root.prepend(sidebar);
  const mobile=N('nav','gaf-mobile');mobile.setAttribute('aria-label','Secciones de Fortnite Infinite');[0,1,2,4].forEach((x,i)=>mobile.append(navitem(items[x],['Mundo','Carrera','Ranking','Espíritus'][i])));const details=N('details'),summary=N('summary');summary.append(ico('menu'),N('span','','Más'));const more=N('div','gaf-morelist');[3,5,6,7].forEach(i=>more.append(navitem(items[i])));const mb=back.cloneNode(true);more.append(mb);details.append(summary,more);mobile.append(details);root.append(mobile);
  

const hero=$('m3fHero'),actions=N('div','gaf-heroactions');
actions.append($('m3fChips'),$('m3fHsRefresh'));hero.append(actions);
const sub=hero.querySelector('.m3f-account');if(sub)sub.textContent='Cada temporada cuenta. Descubre cómo evoluciona tu rendimiento.';
const list=$('m3fHsList'),closed=N('div','gaf-history-panel gaf-history-closed');
closed.append($('m3fHsListT'),$('m3fHsClosedT'),$('m3fHsClosed'));list.append(closed);
const evo=$('m3fHsEvo'),a=$('m3fHsChartA').closest('figure'),b=$('m3fHsChartB').closest('figure'),head=evo.querySelector('.m3f-hs-evo-head'),legend=evo.querySelector('.m3f-hs-legend-chart');
const panelA=N('div','gaf-history-panel gaf-history-chartA'),panelB=N('div','gaf-history-panel gaf-history-chartB');
panelA.append(head,a,legend);panelB.append(b);evo.append(panelA,panelB);
const colors={'Victorias':'#f7ce68','Eliminaciones':'#ff9c91','Partidas':'#83c9ff','Muertes':'#ffb58d','K/D':'#b9a4ff','% de victorias':'#57e0ce','% victorias':'#57e0ce','Tiempo jugado':'#acbbd1','Tiempo':'#acbbd1'};
function decorateCompare(){const table=$('m3fHsCompare').querySelector('table');if(!table)return;table.querySelectorAll('tbody th').forEach(th=>{const color=colors[th.textContent.trim()];if(color)th.style.setProperty('--metric',color);});const wrap=table.parentElement;if(wrap&&wrap.classList.contains('m3f-hs-tablewrap')){wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Comparación de temporadas; desplazamiento horizontal');}}
document.addEventListener('m3f:history-updated',decorateCompare);
const observer=new MutationObserver(decorateCompare);observer.observe($('m3fHsCompare'),{childList:true});
decorateCompare();

})();
