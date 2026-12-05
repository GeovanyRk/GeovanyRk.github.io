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
/* Mundo 03 — Fortnite · Lógica del RANKING competitivo (sin DOM, sin datos de prueba, apta para producción).
   Reutiliza el contrato de «Mi carrera» (fortnite-model.js): el ranking NO tiene otra fuente de estadísticas, solo
   ordena Stats/Scope normalizados. Un adaptador entrega un Leaderboard; la interfaz (js/ranking.js) solo pinta lo que sale de aquí.

   Leaderboard (schema 1) = {
     schema: 1, source: 'mock' | 'gateway' | string, synthetic: boolean,
     seasons: [{ id: 'season' | 'lifetime' | string, label: string }],   // periodos disponibles (los que el origen ofrezca; no se inventan)
     rules?:  { kdMinMatches?: number },                                // el origen puede fijar las reglas; si no, valen las de abajo
     selfId:  string | null,                                            // id del jugador que es «yo» (el de Mi carrera), si hay cuenta vinculada
     sync:    { status, lastUpdated, lastAttempt?, error? },            // MISMA forma que Profile.sync
     players: [{ id, name, verified: boolean,                           // verified = verificación competitiva (en TEST, simulada)
                 scopes: { [seasonId]: Scope | null } }]                // MISMA forma que Profile.scopes; null = sin datos
   }
   El ranking usa solo Stats.overall de cada Scope: wins, kills, matches, kd, minutesPlayed (todo lo que entrega Fortnite-API.com).
   NO se inventa nada más (ni coronas, ni cofres, ni historial por partida, ni puntos, XP o recompensas).

   REGLAS (documentadas también en docs/MI-CARRERA-DATOS.md → «Ranking»):
   · Solo participan cuentas VERIFICADAS; las demás se excluyen y solo se cuentan.
   · Dato AUSENTE (null) ≠ valor CERO (0): el cero es un resultado válido y puntúa/ordena; el ausente no clasifica.
   · K/D exige un mínimo de partidas (por defecto 25; configurable). Sin el mínimo: «sin clasificar», conservando su valor visible.
   · Empates: orden total determinista (ver TIEBREAK): métrica principal → criterios de la categoría → nombre → id. Las posiciones son
     únicas y consecutivas; `tied` solo avisa de que hubo empate en la métrica principal. */
(function () {
  'use strict';
  var NS = (window.GeoArmyFortnite = window.GeoArmyFortnite || {});

  NS.RANKING_DEFAULTS = { kdMinMatches: 25 };
  NS.DEFAULT_SEASONS = [{ id: 'season', label: 'Temporada actual' }, { id: 'lifetime', label: 'Histórico' }];

  function isCount(v) { return typeof v === 'number' && isFinite(v) && v >= 0 && Math.floor(v) === v; }

  /** Reglas vigentes. Prioridad: las del origen (leaderboard.rules) > window.GEOARMY_FORTNITE_RANKING > valores por defecto. */
  NS.rankingRules = function (lb) {
    var win = window.GEOARMY_FORTNITE_RANKING || {}, src = (lb && lb.rules) || {};
    var kd = [src.kdMinMatches, win.kdMinMatches].filter(isCount)[0];
    return { kdMinMatches: kd === undefined ? NS.RANKING_DEFAULTS.kdMinMatches : kd };
  };

  /* Precisión con la que se muestra cada valor: dos valores iguales en pantalla son un EMPATE (no se desempata por decimales ocultos). */
  var PREC = { kd: 100, winRate: 10 };
  function key(o, k) {
    if (!o) return null;
    var v = o[k];
    if (v === null || v === undefined) return null;
    return PREC[k] ? Math.round(v * PREC[k]) : v;
  }

  /* Categorías. `tie` = criterios tras la métrica principal: [estadística, 'desc'|'asc'].
     Se eligen por significado deportivo: a igualdad de victorias, mejor % de victorias (menos partidas); a igualdad de
     eliminaciones, mejor K/D; a igualdad de K/D, más partidas (muestra más fiable); etc. */
  NS.RANK_METRICS = [
    { id: 'wins', label: 'Victorias', stat: 'wins', tie: [['winRate', 'desc'], ['kd', 'desc'], ['kills', 'desc']], needsMin: false },
    { id: 'kills', label: 'Eliminaciones', stat: 'kills', tie: [['kd', 'desc'], ['matches', 'asc']], needsMin: false },
    { id: 'matches', label: 'Partidas jugadas', stat: 'matches', tie: [['wins', 'desc'], ['kills', 'desc']], needsMin: false },
    { id: 'kd', label: 'K/D', stat: 'kd', tie: [['matches', 'desc'], ['wins', 'desc']], needsMin: true },
    { id: 'time', label: 'Tiempo jugado', stat: 'minutesPlayed', tie: [['matches', 'desc'], ['wins', 'desc']], needsMin: false }
  ];
  NS.getMetric = function (id) {
    return NS.RANK_METRICS.filter(function (m) { return m.id === id; })[0] || NS.RANK_METRICS[0];
  };
  /** Valor formateado de una categoría. long: «127 h 52 min»; short (tablas estrechas): «127 h 52 m». */
  NS.formatMetric = function (metric, v, short) {
    var f = NS.fmt;
    if (v === null || v === undefined) return '—';
    if (metric.id === 'kd') return f.dec(v, 2);
    if (metric.id === 'time') return short ? f.timeShort(v) : f.time(v);
    return f.int(v);
  };

  function normName(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function cmpNum(a, b, dir) {            // nulos siempre al final, en ambos sentidos
    if (a === null && b === null) return 0;
    if (a === null) return 1;
    if (b === null) return -1;
    return a === b ? 0 : (dir === 'asc' ? (a < b ? -1 : 1) : (a > b ? -1 : 1));
  }
  function cmpStr(a, b) { return a < b ? -1 : a > b ? 1 : 0; }

  /* Comparador total y determinista: no depende del orden de entrada ni de localeCompare/ICU. */
  function comparator(metric) {
    var chain = [[metric.stat, 'desc']].concat(metric.tie);
    return function (a, b) {
      for (var i = 0; i < chain.length; i++) {
        var c = cmpNum(key(a.stats, chain[i][0]), key(b.stats, chain[i][0]), chain[i][1]);
        if (c) return c;
      }
      return cmpStr(normName(a.name), normName(b.name)) || cmpStr(a.name, b.name) || cmpStr(a.id, b.id);
    };
  }

  /** Valida y completa un Leaderboard de cualquier adaptador. Nunca lanza: lo dudoso pasa a vacío/'error'. */
  NS.normalizeLeaderboard = function (raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var seasons = (Array.isArray(raw.seasons) ? raw.seasons : []).filter(function (s) { return s && s.id; })
      .map(function (s) { return { id: String(s.id), label: String(s.label || s.id) }; });
    if (!seasons.length) seasons = NS.DEFAULT_SEASONS.slice();
    var seen = {}, players = [];
    (Array.isArray(raw.players) ? raw.players : []).forEach(function (p) {
      if (!p || p.id === undefined || p.id === null || !p.name) return;
      var id = String(p.id);
      if (seen[id]) return;                      // id repetido: gana el primero
      seen[id] = 1;
      var scopes = {};
      seasons.forEach(function (s) { scopes[s.id] = NS.normScope(p.scopes && p.scopes[s.id]); });
      players.push({ id: id, name: String(p.name).slice(0, 32), verified: p.verified === true, scopes: scopes });
    });
    var rules = {};
    if (raw.rules && isCount(raw.rules.kdMinMatches)) rules.kdMinMatches = raw.rules.kdMinMatches;
    return {
      schema: NS.SCHEMA, source: String(raw.source || 'desconocido'), synthetic: raw.synthetic === true,
      seasons: seasons, rules: rules,
      selfId: raw.selfId !== undefined && raw.selfId !== null && seen[String(raw.selfId)] ? String(raw.selfId) : null,
      sync: NS.normSync(raw.sync),
      players: players
    };
  };

  /** Estado del conjunto (mismos dos ejes que Mi carrera: proceso de sincronización vs. disponibilidad real). */
  NS.deriveBoardView = function (lb, now) {
    now = now || Date.now();
    var st = lb.sync.status;
    var age = lb.sync.lastUpdated ? now - Date.parse(lb.sync.lastUpdated) : null;
    var attemptAge = lb.sync.lastAttempt ? now - Date.parse(lb.sync.lastAttempt) : null;
    if (st === 'ok' && age !== null && age > NS.STALE_AFTER_MS) st = 'stale';
    var participants = lb.players.filter(function (p) { return p.verified; }).length;
    var access = st === 'syncing' ? 'syncing' : st === 'error' ? 'error' : participants === 0 ? 'empty' : st === 'stale' ? 'stale' : 'available';
    return { sync: st, access: access, ageMs: age, attemptAgeMs: attemptAge, participants: participants,
             hasPlayers: lb.players.length > 0, dim: access === 'stale' || access === 'error' };
  };

  /** Clasificación de una categoría y un periodo. Pura y determinista. */
  NS.buildRanking = function (lb, opts) {
    opts = opts || {};
    var metric = typeof opts.metric === 'string' ? NS.getMetric(opts.metric) : (opts.metric || NS.RANK_METRICS[0]);
    var scope = opts.scope || (lb.seasons[0] && lb.seasons[0].id);
    var rules = NS.rankingRules(lb);
    var minMatches = metric.needsMin ? rules.kdMinMatches : 0;
    var participants = lb.players.filter(function (p) { return p.verified; });
    var ranked = [], below = [], none = [];
    participants.forEach(function (p) {
      var sc = p.scopes[scope], o = sc && sc.overall ? sc.overall : null;
      var v = o ? o[metric.stat] : null;
      var row = { id: p.id, name: p.name, stats: o, value: v === undefined ? null : v };
      if (row.value === null) { row.reason = 'no_data'; none.push(row); }
      else if (minMatches > 0 && (o.matches === null || o.matches < minMatches)) {
        // Sin el mínimo de partidas (o sin poder comprobarlo si faltan las partidas): no clasifica, pero su valor se conserva.
        if (o.matches === null) { row.reason = 'no_data'; none.push(row); } else { row.reason = 'below_min'; below.push(row); }
      } else ranked.push(row);
    });
    var cmp = comparator(metric);
    ranked.sort(cmp);
    ranked.forEach(function (r, i) {
      r.pos = i + 1;
      var k = key(r.stats, metric.stat);
      var prev = ranked[i - 1], next = ranked[i + 1];
      r.tied = !!((prev && key(prev.stats, metric.stat) === k) || (next && key(next.stats, metric.stat) === k));
    });
    below.sort(function (a, b) { return cmpNum(a.stats.matches, b.stats.matches, 'desc') || cmp(a, b); });
    none.sort(function (a, b) { return cmpStr(normName(a.name), normName(b.name)) || cmpStr(a.name, b.name) || cmpStr(a.id, b.id); });
    return {
      metric: metric, scope: scope, rules: rules, minMatches: minMatches,
      ranked: ranked, unranked: below.concat(none),
      participants: participants.length, excludedUnverified: lb.players.length - participants.length, total: lb.players.length
    };
  };

  /** Búsqueda por nombre (sin distinguir mayúsculas ni acentos). Conserva la posición real de cada jugador. */
  NS.searchRows = function (rows, query) {
    var q = normName(String(query || '').trim());
    if (!q) return rows;
    return rows.filter(function (r) { return normName(r.name).indexOf(q) >= 0; });
  };

  /** «Mi posición» a partir de un ranking ya construido. */
  NS.findSelf = function (lb, res) {
    var me = lb.selfId ? lb.players.filter(function (p) { return p.id === lb.selfId; })[0] : null;
    if (!me) return { state: 'none' };
    if (!me.verified) return { state: 'unverified', name: me.name };
    var i, row;
    for (i = 0; i < res.ranked.length; i++) if (res.ranked[i].id === me.id) { row = res.ranked[i]; break; }
    if (row) {
      var above = res.ranked[i - 1] || null, below = res.ranked[i + 1] || null;
      return { state: 'ranked', name: me.name, row: row, of: res.ranked.length,
               above: above, below: below,
               gapAbove: above ? above.value - row.value : null,      // lo que le falta para alcanzar al de arriba (en la unidad de la categoría)
               leadBelow: below ? row.value - below.value : null };
    }
    var un = res.unranked.filter(function (r) { return r.id === me.id; })[0];
    if (un && un.reason === 'below_min') return { state: 'below_min', name: me.name, row: un, needed: res.minMatches - un.stats.matches, min: res.minMatches };
    return { state: 'no_data', name: me.name };
  };

  /** Cambios de posición entre dos clasificaciones de la misma categoría: id → posiciones ganadas (+) o perdidas (−);
      'new' si no estaba clasificado antes. Sirve para mostrar ▲/▼ tras una actualización (o una simulación). */
  NS.positionChanges = function (prevRes, curRes) {
    var before = {}, out = {};
    prevRes.ranked.forEach(function (r) { before[r.id] = r.pos; });
    curRes.ranked.forEach(function (r) { out[r.id] = before[r.id] === undefined ? 'new' : before[r.id] - r.pos; });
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
/* Mundo 03 — Fortnite · «Ranking» · controlador de interfaz.
   Solo conoce el contrato (fortnite-model.js), la lógica de clasificación (fortnite-ranking.js) y un adaptador
   (gateway si está activo; si no, el de prueba en TEST). No calcula estadísticas: ordena las que entrega el adaptador. */
(function () {
  'use strict';
  var NS = window.GeoArmyFortnite, UI = window.GeoArmyUI;
  var el = UI.el, fill = UI.fill, icon = UI.icon, chip = UI.chip, announce = UI.announce;
  var $ = function (id) { return document.getElementById(id); };
  var adapter = NS.adapters.gateway && NS.adapters.gateway.enabled ? NS.adapters.gateway : (NS.adapters.mock || null);

  var S = { lb: null, error: '', busy: false, req: 0, metric: 'wins', season: null, query: '', changes: null };
  try {
    var mv = localStorage.getItem('m3f:ranking:metric'); if (NS.RANK_METRICS.some(function (m) { return m.id === mv; })) S.metric = mv;
    S.season = localStorage.getItem('m3f:ranking:season') || null;
  } catch (e) { /* sin almacenamiento */ }

  var ACCESS = {
    loading: { tone: 'info', ico: 'sync', text: 'Cargando…' },
    syncing: { tone: 'info', ico: 'sync', text: 'Sincronizando…' },
    available: { tone: 'ok', ico: 'check', text: 'Clasificación disponible' },
    empty: { tone: 'idle', ico: 'info', text: 'Ranking vacío' },
    error: { tone: 'err', ico: 'alert', text: 'Error de API' },
    stale: { tone: 'warn', ico: 'clock', text: 'Datos desactualizados' }
  };
  var COLS = [{ id: 'wins', stat: 'wins', label: 'Victorias' }, { id: 'kills', stat: 'kills', label: 'Elim.' }, { id: 'matches', stat: 'matches', label: 'Partidas' },
              { id: 'kd', stat: 'kd', label: 'K/D' }, { id: 'time', stat: 'minutesPlayed', label: 'Tiempo' }];
  var MEDAL = { 1: 'oro', 2: 'plata', 3: 'bronce' };
  var UNIT = { wins: ['victoria', 'victorias'], kills: ['eliminación', 'eliminaciones'], matches: ['partida', 'partidas'] };

  /* ---------- derivados ---------- */
  function seasons() { return S.lb ? S.lb.seasons : NS.DEFAULT_SEASONS; }
  function seasonId() {
    var list = seasons();
    return list.some(function (s) { return s.id === S.season; }) ? S.season : list[0].id;
  }
  function seasonLabel() { var id = seasonId(); return (seasons().filter(function (s) { return s.id === id; })[0] || {}).label || ''; }
  function metric() { return NS.getMetric(S.metric); }
  function view() {
    if (!S.lb) return { lb: null, access: S.error && !S.busy ? 'error' : 'loading' };
    var bv = NS.deriveBoardView(S.lb), access = bv.access;
    if (S.busy) access = 'syncing'; else if (S.error) access = 'error';
    return { lb: S.lb, bv: bv, access: access, res: NS.buildRanking(S.lb, { metric: metric(), scope: seasonId() }) };
  }
  function isSynthetic(v) { return v.lb ? v.lb.synthetic : !!(adapter && adapter.id === 'mock'); }
  function delta(id) {
    var d = S.changes && S.changes[seasonId() + '|' + S.metric]; d = d ? d[id] : undefined;
    if (d === undefined || d === 0) return null;
    var syn = S.lb && S.lb.synthetic ? ' (simulado)' : '';
    if (d === 'new') return el('span', { class: 'm3f-rk-delta is-new', title: 'Entra en la clasificación' + syn }, 'nuevo');
    return el('span', { class: 'm3f-rk-delta ' + (d > 0 ? 'is-up' : 'is-down'), title: (d > 0 ? 'Sube ' : 'Baja ') + Math.abs(d) + (Math.abs(d) === 1 ? ' posición' : ' posiciones') + syn },
      icon(d > 0 ? 'up' : 'down'), el('span', { text: String(Math.abs(d)) }), el('span', { class: 'm3f-sr', text: d > 0 ? ' posiciones ganadas' : ' posiciones perdidas' }));
  }
  function when(iso, ageMs) { return iso ? NS.fmt.date(iso) + ' · ' + NS.fmt.ago(ageMs) : null; }
  function statText(col, stats) {
    var m = NS.getMetric(col.id), v = stats ? stats[col.stat] : null;
    return NS.formatMetric(m, v === undefined ? null : v, true);
  }

  /* ---------- Hero y banner ---------- */
  function renderHero(v) {
    var ac = ACCESS[v.access];
    fill($('m3fChips'),
      isSynthetic(v) ? el('span', { class: 'm3f-chip m3f-tone-test', title: 'Ningún dato de esta página es real' }, icon('flask'), el('span', { text: 'TEST · datos sintéticos' })) : null,
      chip(ac.tone, ac.ico, ac.text));
  }
  function renderBanner(v) {
    var slot = $('m3fBanner'), b = null, lb = v.lb;
    var last = lb && lb.sync.lastUpdated ? NS.fmt.ago(v.bv.ageMs) + ' (' + NS.fmt.date(lb.sync.lastUpdated) + ')' : null;
    var hint = ' Puedes volver a intentarlo con el botón de actualizar.';
    if (v.access === 'error') {
      var msg = (lb && lb.sync.error ? lb.sync.error.message : S.error) || 'El servicio no respondió.';
      b = { tone: 'err', ico: 'alert', title: 'Error de API',
        text: msg + ' ' + (lb && lb.players.length ? 'Mostramos la última clasificación guardada' + (last ? '; la última sincronización correcta fue ' + last : '') + '.' : 'Todavía no hay ninguna clasificación que mostrar.') + hint };
    } else if (v.access === 'stale') {
      b = { tone: 'warn', ico: 'clock', title: 'Datos desactualizados', text: 'La última sincronización correcta fue ' + last + '. Las posiciones pueden no reflejar las partidas más recientes.' + hint };
    } else if (v.access === 'empty') {
      b = { tone: 'info', ico: 'users', title: 'Ranking vacío', text: 'Aún no hay cuentas verificadas en el ranking competitivo.' + (lb.synthetic ? ' En TEST la verificación es simulada.' : '') };
    } else if (v.access === 'loading') {
      b = { tone: 'info', ico: 'sync', title: 'Cargando clasificación', text: 'Obteniendo los jugadores y sus estadísticas…' };
    } else if (v.access === 'syncing') {
      b = { tone: 'info', ico: 'sync', title: 'Sincronización en curso', text: lb && lb.players.length ? 'Actualizando la clasificación; mientras tanto se muestra la última guardada.' : 'Sincronizando la clasificación…' };
    }
    if (!b) return fill(slot);
    fill(slot, el('div', { class: 'm3f-banner m3f-tone-' + b.tone, role: b.tone === 'err' ? 'alert' : null }, icon(b.ico),
      el('div', { class: 'm3f-banner-body' }, el('strong', { text: b.title }), el('span', { text: b.text }))));
  }

  /* ---------- Resumen (participantes, clasificados, actualización, periodo) ---------- */
  function kpi(label, value, sub, cls) {
    return el('div', { class: 'm3f-kpi' + (cls ? ' ' + cls : '') + (value === '—' ? ' is-empty' : '') },
      el('span', { class: 'm3f-kpi-label', text: label }), el('strong', { class: 'm3f-kpi-value', text: value }), sub ? el('span', { class: 'm3f-kpi-sub', text: sub }) : null);
  }
  function renderMeta(v) {
    var lb = v.lb, res = v.res, f = NS.fmt;
    var noRank = res ? res.unranked.length : 0;
    var upd = '—', updSub = '';
    if (lb && lb.sync.lastUpdated) { upd = f.date(lb.sync.lastUpdated); updSub = f.ago(v.bv.ageMs); }
    else if (lb) { upd = 'Ninguna todavía'; }
    if (lb && lb.sync.lastAttempt && lb.sync.lastAttempt !== lb.sync.lastUpdated && v.access === 'error') updSub += (updSub ? ' · ' : '') + 'último intento: ' + f.ago(v.bv.attemptAgeMs) + ' (falló)';
    fill($('m3fRkMeta'),
      kpi('Participantes', lb ? f.int(v.bv.participants) : '—', lb ? (res.excludedUnverified ? f.int(res.excludedUnverified) + (res.excludedUnverified === 1 ? ' cuenta sin verificar excluida' : ' cuentas sin verificar excluidas') : 'Solo cuentas verificadas') : ''),
      kpi('Clasificados', res ? f.int(res.ranked.length) : '—', res ? metric().label + (noRank ? ' · ' + f.int(noRank) + ' sin clasificar' : '') : ''),
      kpi('Última actualización', upd, updSub, 'm3f-kpi-date'),
      kpi('Periodo', lb || !S.busy ? seasonLabel() : '—', isSynthetic(v) ? 'Datos sintéticos (TEST)' : '', 'm3f-kpi-date'));
  }

  /* ---------- Controles ---------- */
  function renderControls(v) {
    var tabs = $('m3fRkMetrics'), busy = S.busy;
    fill(tabs);
    NS.RANK_METRICS.forEach(function (m, i) {
      var on = m.id === S.metric;
      tabs.appendChild(el('button', { type: 'button', role: 'tab', id: 'm3fRkTab-' + m.id, class: 'm3f-tab' + (on ? ' is-on' : ''), 'aria-selected': on ? 'true' : 'false',
        'aria-controls': 'm3fRkResults', tabindex: on ? '0' : '-1', onclick: function () { setMetric(m.id, false); },
        onkeydown: function (e) {
          var n = NS.RANK_METRICS.length, j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
          if (j < 0) return; e.preventDefault(); setMetric(NS.RANK_METRICS[(j + n) % n].id, true);
        } }, m.label));
    });
    var sel = $('m3fRkSeason'), cur = seasonId();
    fill(sel);
    seasons().forEach(function (s) { var o = el('option', { value: s.id, text: s.label }); if (s.id === cur) o.selected = true; sel.appendChild(o); });
    sel.disabled = !S.lb;
    var btn = $('m3fRkRefresh'), label = v.access === 'error' ? 'Reintentar' : 'Actualizar';
    fill(btn, icon('sync'), el('span', { text: busy ? 'Actualizando…' : label }));
    btn.disabled = !!busy;
    var m = metric(), note = $('m3fRkNote');
    note.hidden = m.id !== 'kd';
    if (m.id === 'kd') note.textContent = 'K/D: solo clasifican los jugadores con al menos ' + NS.rankingRules(S.lb).kdMinMatches + ' partidas en el periodo (provisional en TEST; configurable).';
  }
  function setMetric(id, focus) {
    S.metric = id;
    try { localStorage.setItem('m3f:ranking:metric', id); } catch (e) { /* sin almacenamiento */ }
    render();
    if (focus) { var b = $('m3fRkTab-' + id); if (b) b.focus(); }
    announce('Clasificación por ' + metric().label);
  }
  function setSeason(id) {
    S.season = id;
    try { localStorage.setItem('m3f:ranking:season', id); } catch (e) { /* sin almacenamiento */ }
    render();
    announce('Periodo: ' + seasonLabel());
  }

  /* ---------- Podio ---------- */
  function secondary(r) {
    var parts = [];
    if (r.stats) {
      if (S.metric !== 'matches' && r.stats.matches !== null) parts.push(NS.fmt.int(r.stats.matches) + ' partidas');
      if (S.metric !== 'kd' && r.stats.kd !== null) parts.push('K/D ' + NS.fmt.dec(r.stats.kd, 2));
    }
    return parts.join(' · ');
  }
  function meTag() { return el('span', { class: 'm3f-rk-me', text: 'TÚ' }); }
  function renderPodium(v) {
    var box = $('m3fRkPodium'), res = v.res, m = metric(), self = v.lb.selfId;
    var items = [1, 2, 3].map(function (n) {
      var r = res.ranked[n - 1];
      if (!r) return el('li', { class: 'm3f-pod m3f-pod--' + n + ' is-vacant' }, el('span', { class: 'm3f-pod-medal', 'aria-hidden': 'true', text: String(n) }),
        el('strong', { class: 'm3f-pod-name', text: 'Puesto libre' }), el('span', { class: 'm3f-pod-value', text: '—' }));
      return el('li', { class: 'm3f-pod m3f-pod--' + n + (r.id === self ? ' is-me' : ''), 'aria-label': 'Puesto ' + n + ', ' + MEDAL[n] + ': ' + r.name },
        el('span', { class: 'm3f-pod-medal', 'aria-hidden': 'true', text: String(n) }),
        el('strong', { class: 'm3f-pod-name' }, el('span', { class: 'm3f-pod-name-text', text: r.name }), r.id === self ? meTag() : null),
        el('span', { class: 'm3f-pod-value', text: NS.formatMetric(m, r.value, false) }),
        el('span', { class: 'm3f-pod-unit', text: m.label }),
        el('span', { class: 'm3f-pod-sub', text: secondary(r) }),
        el('span', { class: 'm3f-pod-flags' }, r.tied ? el('span', { class: 'm3f-rk-tied', title: 'Empate en ' + m.label + ' resuelto por los criterios de desempate' }, 'empate') : null, delta(r.id)));
    });
    fill(box, el('h2', { class: 'm3f-sec-title', text: 'Podio · ' + m.label }), el('ol', { class: 'm3f-podium' }, items));
  }

  /* ---------- Mi posición ---------- */
  function gapText(m, gap, aboveName, pos) {
    var g;
    if (m.id === 'kd') g = NS.fmt.dec(gap, 2), g = g === '0,00' ? null : g + ' de K/D';
    else if (m.id === 'time') g = gap > 0 ? NS.fmt.time(gap) : null;
    else g = gap > 0 ? NS.fmt.int(gap) + ' ' + UNIT[m.id][gap === 1 ? 0 : 1] : null;
    return g ? 'A ' + g + ' del puesto ' + (pos - 1) + ' (' + aboveName + ').' : 'Empatas en ' + m.label + ' con ' + aboveName + '; el desempate lo decide a su favor.';
  }
  function renderMe(v) {
    var box = $('m3fRkMe'), res = v.res, m = metric(), me = NS.findSelf(v.lb, res), synth = v.lb.synthetic;
    var head = el('div', { class: 'm3f-card-head' }, el('h2', { class: 'm3f-card-title', text: 'Tu posición' }), el('span', { class: 'm3f-rk-me', text: 'TÚ' }));
    var body, cls = '';
    if (me.state === 'none') {
      body = [el('p', { class: 'm3f-rk-me-lead', text: 'Todavía no hay una cuenta vinculada.' }), el('p', { class: 'm3f-help', text: 'Vincula tu cuenta de Epic Games y verifícala en Mi carrera para participar en el ranking competitivo' + (synth ? ' (en TEST, ambos pasos son simulados).' : '.') }),
        el('a', { class: 'm3f-btn m3f-btn-primary', href: 'mi-carrera.html' }, 'Ir a Mi carrera')];
    } else if (me.state === 'unverified') {
      cls = ' is-off';
      body = [el('p', { class: 'm3f-rk-me-lead', text: me.name + ' · sin verificar' }), el('p', { class: 'm3f-help', text: 'Las cuentas sin verificar no participan en el ranking competitivo.' + (synth ? ' En TEST la verificación es simulada.' : '') }),
        el('a', { class: 'm3f-btn m3f-btn-primary', href: 'mi-carrera.html' }, synth ? 'Verificar en Mi carrera (simulado)' : 'Verificar en Mi carrera')];
    } else if (me.state === 'ranked') {
      var r = me.row;
      body = [el('div', { class: 'm3f-rk-me-main' },
          el('div', { class: 'm3f-rk-me-pos' }, el('span', { class: 'm3f-rk-me-hash', text: '#' }), el('strong', { text: String(r.pos) }), el('span', { class: 'm3f-rk-me-of', text: 'de ' + me.of }), delta(r.id)),
          el('div', { class: 'm3f-rk-me-val' }, el('strong', { text: NS.formatMetric(m, r.value, false) }), el('span', { text: m.label + ' · ' + seasonLabel() }))),
        el('p', { class: 'm3f-help', text: me.above ? gapText(m, me.gapAbove, me.above.name, r.pos) : 'Lideras esta categoría.' + (me.below ? ' Tu ventaja sobre ' + me.below.name + ' es de ' + (m.id === 'kd' ? NS.fmt.dec(me.leadBelow, 2) + ' de K/D' : m.id === 'time' ? NS.fmt.time(me.leadBelow) : NS.fmt.int(me.leadBelow) + ' ' + UNIT[m.id][me.leadBelow === 1 ? 0 : 1]) + '.' : '') }),
        r.tied && !(me.above && /^Empatas/.test(gapText(m, me.gapAbove, me.above.name, r.pos))) ? el('p', { class: 'm3f-help' }, 'Hay empate en ' + m.label + ': tu puesto se decide por los criterios de desempate.') : null,
        el('button', { type: 'button', class: 'm3f-btn m3f-btn-ghost', onclick: goToMe }, 'Ver mi fila en la tabla')];
    } else if (me.state === 'below_min') {
      cls = ' is-off';
      body = [el('p', { class: 'm3f-rk-me-lead', text: 'Aún no clasificas en ' + m.label }),
        el('p', { class: 'm3f-help', text: 'Te faltan ' + NS.fmt.int(me.needed) + (me.needed === 1 ? ' partida' : ' partidas') + ' para llegar al mínimo de ' + me.min + ' en este periodo. Tu K/D actual es ' + NS.fmt.dec(me.row.value, 2) + '.' })];
    } else {
      cls = ' is-off';
      body = [el('p', { class: 'm3f-rk-me-lead', text: 'Sin datos tuyos en este periodo' }),
        el('p', { class: 'm3f-help', text: 'No hay estadísticas disponibles para ' + me.name + ' en ' + seasonLabel() + '. Si tu cuenta es privada, hazla pública en Fortnite y actualiza.' })];
    }
    box.className = 'm3f-card m3f-rk-mecard' + cls;
    fill(box, head, body);
  }
  function goToMe() {
    var v = view(); if (!v.lb) return;
    if (S.query) { S.query = ''; var inp = $('m3fRkSearch'); if (inp) inp.value = ''; renderTable(v); }
    var row = document.querySelector('.m3f-rk-table tr.is-me');
    if (row) { row.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); row.focus({ preventScroll: true }); }
  }

  /* ---------- Tabla ---------- */
  function th(col, active) { return el('th', { scope: 'col', class: 'c-stat' + (col.id === active ? ' is-active' : ''), text: col.label }); }
  function dataRow(r, v, unranked) {
    var m = metric(), self = v.lb.selfId, isMe = r.id === self;
    var tr = el('tr', { class: (isMe ? 'is-me ' : '') + (unranked ? 'is-unranked ' : '') + (!unranked && r.pos <= 3 ? 'is-top is-top' + r.pos : ''), tabindex: isMe ? '-1' : null, 'data-id': r.id });
    var pos = unranked ? el('span', { class: 'm3f-rk-nopos', text: '—', 'aria-label': 'Sin clasificar' }) : el('span', { class: 'm3f-rk-pos', text: String(r.pos) });
    tr.appendChild(el('th', { scope: 'row', class: 'c-pos' }, pos, unranked ? null : delta(r.id)));
    var tags = [];
    if (isMe) tags.push(meTag());
    if (unranked) tags.push(el('span', { class: 'm3f-rk-reason', text: r.reason === 'below_min' ? 'Mín. ' + v.res.minMatches + ' partidas' : 'Sin datos' }));
    else if (r.tied) tags.push(el('span', { class: 'm3f-rk-tied', title: 'Empate en ' + m.label + ' resuelto por los criterios de desempate', text: 'empate' }));
    var sub = secondary(r);
    tr.appendChild(el('td', { class: 'c-name' }, el('span', { class: 'm3f-rk-name' }, el('span', { class: 'm3f-rk-name-text', text: r.name }), tags), sub ? el('span', { class: 'm3f-rk-sub', text: sub }) : null));
    COLS.forEach(function (c) {
      var absent = !r.stats || r.stats[c.stat] === null || r.stats[c.stat] === undefined;
      tr.appendChild(el('td', { class: 'c-stat' + (c.id === m.id ? ' is-active' : '') + (absent ? ' is-absent' : ''), 'aria-label': absent ? c.label + ': sin datos' : null, text: statText(c, r.stats) }));
    });
    return tr;
  }
  function renderTable(v) {
    v = v || view();
    var body = $('m3fRkTableBody'), res = v.res, m = metric(), q = S.query;
    var ranked = NS.searchRows(res.ranked, q), unr = NS.searchRows(res.unranked, q), total = res.ranked.length + res.unranked.length;
    var table = el('table', { class: 'm3f-rk-table' }, el('caption', { class: 'm3f-sr', text: 'Clasificación de ' + m.label + ' · ' + seasonLabel() }),
      el('thead', {}, el('tr', {}, el('th', { scope: 'col', class: 'c-pos', text: '#' }), el('th', { scope: 'col', class: 'c-name', text: 'Jugador' }), COLS.map(function (c) { return th(c, m.id); }))));
    var tb = el('tbody', {});
    ranked.forEach(function (r) { tb.appendChild(dataRow(r, v, false)); });
    table.appendChild(tb);
    if (unr.length) {
      var tu = el('tbody', { class: 'm3f-rk-unranked' },
        el('tr', { class: 'm3f-rk-sep' }, el('th', { colspan: String(2 + COLS.length), scope: 'colgroup', text: 'Sin clasificar en esta categoría · ' + unr.length })));
      unr.forEach(function (r) { tu.appendChild(dataRow(r, v, true)); });
      table.appendChild(tu);
    }
    var none = (q && !ranked.length && !unr.length) ? el('div', { class: 'm3f-empty' }, icon('search'), el('strong', { text: 'Sin resultados' }), el('span', { text: 'Ningún jugador coincide con «' + q + '».' })) : null;
    fill(body, none ? none : el('div', { class: 'm3f-rk-scroll' }, table));
    var cnt = $('m3fRkCount');
    cnt.textContent = q ? 'Mostrando ' + (ranked.length + unr.length) + ' de ' + total + ' jugadores' : total + ' jugadores';
    $('m3fRkClear').hidden = !q;
  }

  /* ---------- Estados sin datos ---------- */
  function skeleton() {
    var rows = [];
    for (var i = 0; i < 8; i++) rows.push(el('div', { class: 'm3f-skel-row' }, el('span', { class: 'm3f-skel s-pos' }), el('span', { class: 'm3f-skel s-name' }), el('span', { class: 'm3f-skel s-val' })));
    return rows;
  }
  function renderEmptyAll(v) {
    var st = $('m3fRkState');
    if (v.access === 'loading') {
      st.className = 'm3f-rk-state is-loading';
      fill(st, el('div', { class: 'm3f-podium m3f-podium-skel', 'aria-hidden': 'true' }, [1, 2, 3].map(function (n) { return el('div', { class: 'm3f-pod m3f-pod--' + n + ' is-skel' }, el('span', { class: 'm3f-skel s-medal' }), el('span', { class: 'm3f-skel s-name' }), el('span', { class: 'm3f-skel s-val' })); })),
        el('div', { class: 'm3f-card m3f-rk-tablecard' }, el('div', { class: 'm3f-rk-skel', 'aria-hidden': 'true' }, skeleton()), el('p', { class: 'm3f-sr', text: 'Cargando clasificación…' })));
      return;
    }
    st.className = 'm3f-rk-state';
    fill(st, el('div', { class: 'm3f-empty' }, icon('alert'), el('strong', { text: 'No se pudo cargar la clasificación' }), el('span', { text: S.error || 'El servicio no respondió.' })));
  }

  /* ---------- Render ---------- */
  function render() {
    var v = view(), host = $('m3fRkResults');
    renderHero(v); renderBanner(v); renderMeta(v); renderControls(v);
    var data = !!v.lb && v.access !== 'empty';
    ['m3fRkPodium', 'm3fRkMe', 'm3fRkTableCard'].forEach(function (id) { $(id).hidden = !data; });
    $('m3fRkState').hidden = data;
    host.setAttribute('aria-busy', S.busy ? 'true' : 'false');
    host.classList.toggle('is-dim', data && (v.access === 'error' || v.access === 'stale'));
    $('m3fRkSearch').disabled = !data;
    if (data) fill($('m3fRkState'), []);
    if (!v.lb) renderEmptyAll(v);
    else if (v.access === 'empty') {
      var st = $('m3fRkState'); st.className = 'm3f-rk-state';
      fill(st, el('div', { class: 'm3f-empty' }, icon('users'), el('strong', { text: 'Aún no hay jugadores clasificados' }),
        el('span', { text: 'Solo participan cuentas verificadas.' + (v.res.excludedUnverified ? ' ' + v.res.excludedUnverified + (v.res.excludedUnverified === 1 ? ' cuenta sin verificar queda' : ' cuentas sin verificar quedan') + ' fuera.' : '') })));
      $('m3fRkCount').textContent = '0 jugadores';
    } else { renderPodium(v); renderMe(v); renderTable(v); }
    renderFine(v);
    document.dispatchEvent(new CustomEvent('m3f:ranking-updated'));
  }
  var STAT_WORDS = { winRate: { desc: 'mayor % de victorias' }, kd: { desc: 'mayor K/D' }, kills: { desc: 'más eliminaciones' }, wins: { desc: 'más victorias' }, matches: { desc: 'más partidas', asc: 'menos partidas' } };
  function renderFine(v) {
    var m = metric(), rules = NS.rankingRules(S.lb);
    var crit = m.tie.map(function (t) { return (STAT_WORDS[t[0]] || {})[t[1]] || t[0]; });
    var lines = [
      'Solo participan cuentas verificadas' + (v.lb && v.lb.synthetic ? ' (en TEST la verificación es simulada)' : '') + '. El orden es de mayor a menor.',
      'Empates en ' + m.label + ': ' + crit.join(', ') + '; después, nombre (A–Z) e identificador. Las posiciones son únicas y el aviso «empate» marca los puestos igualados.',
      'Un dato ausente («—») no es lo mismo que un cero: el cero puntúa y ordena; el ausente deja al jugador sin clasificar en esa categoría.',
      'K/D: mínimo de ' + rules.kdMinMatches + ' partidas en el periodo.'
    ];
    $('m3fRkFine').textContent = (v.lb && v.lb.synthetic ? 'Todos los datos de esta página son sintéticos (TEST): los jugadores no existen y no corresponden a ninguna cuenta real. ' : '')
      + 'Solo se usan estadísticas que proporciona Fortnite-API.com (victorias, eliminaciones, partidas, K/D y tiempo jugado). No hay recompensas, XP ni monedas asociadas.';
    fill($('m3fRkRules'), lines.map(function (l) { return el('li', { text: l }); }));
  }

  /* ---------- Carga ---------- */
  function computeChanges(prev, next) {
    var out = {};
    next.seasons.forEach(function (se) {
      NS.RANK_METRICS.forEach(function (m) { out[se.id + '|' + m.id] = NS.positionChanges(NS.buildRanking(prev, { metric: m, scope: se.id }), NS.buildRanking(next, { metric: m, scope: se.id })); });
    });
    return out;
  }
  function load(refresh) {
    if (!adapter) { S.error = 'No hay ningún origen de datos configurado.'; S.busy = false; return render(); }
    var id = ++S.req, call = refresh === true && typeof adapter.refreshLeaderboard === 'function' ? adapter.refreshLeaderboard : adapter.getLeaderboard;
    S.busy = true; S.error = ''; render();
    var p; try { p = call.call(adapter); } catch (e) { p = Promise.reject(e); }
    p.then(function (raw) {
      if (id !== S.req) return;
      var lb = NS.normalizeLeaderboard(raw), prev = S.lb;
      S.busy = false; S.error = '';
      S.changes = prev ? computeChanges(prev, lb) : null;
      S.lb = lb; render();
      var moved = S.changes && S.changes[seasonId() + '|' + S.metric] ? Object.keys(S.changes[seasonId() + '|' + S.metric]).filter(function (k) { return S.changes[seasonId() + '|' + S.metric][k] !== 0; }).length : 0;
      announce(prev ? 'Clasificación actualizada' + (moved ? ': ' + moved + (moved === 1 ? ' jugador cambió' : ' jugadores cambiaron') + ' de posición.' : '.') : 'Clasificación cargada.');
    }).catch(function (e) {
      if (id !== S.req) return;
      S.busy = false; S.error = (e && e.message) || 'Error desconocido.'; render(); announce('Error al cargar la clasificación');
    });
  }

  /* ---------- Eventos de los controles estáticos ---------- */
  $('m3fRkSeason').addEventListener('change', function (e) { setSeason(e.target.value); });
  $('m3fRkRefresh').addEventListener('click', function () { load(true); });
  $('m3fRkSearch').addEventListener('input', function (e) { S.query = e.target.value; var v = view(); if (v.lb && v.access !== 'empty') renderTable(v); });
  $('m3fRkClear').addEventListener('click', function () { S.query = ''; var i = $('m3fRkSearch'); i.value = ''; var v = view(); if (v.lb && v.access !== 'empty') renderTable(v); i.focus(); });

  window.GeoArmyRanking = { reload: function () { load(false); }, render: render };
  render();
  load(false);
})();

/* INFINITE / Graphite Competitive — presentación OWNER de Ranking, 2026-12-05 */
(function(){'use strict';const root=document.querySelector('.m3f-seccion--ranking'), main=document.querySelector('.m3f-ranking'), $=id=>document.getElementById(id);if(!root||!main||document.body.classList.contains('gaf-graphite')||['m3fHero','m3fChips','m3fRkRefresh','m3fRkResults','m3fRkMeta','m3fRkTableCard','m3fRkTableBody','m3fRkMetrics','m3fRkPodium','m3fRkMe'].some(id=>!$(id)))return;
const N=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
  const icons={globe:'M3 12h18 M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 3c5 5 5 13 0 18-5-5-5-13 0-18',chart:'M4 19V5 M4 19h16 M8 15l4-5 4 3 4-7',trophy:'M8 3h8v6a4 4 0 0 1-8 0V3 M8 5H4v2a4 4 0 0 0 4 4 M16 5h4v2a4 4 0 0 1-4 4 M12 13v5 M7 21h10 M9 18h6',history:'M3 12a9 9 0 1 1 3 7 M3 5v7h7 M12 7v5l4 2',spark:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',target:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8',swords:'M4 3l5 1 11 12-4 4L4 9z M14 10l6-6V3l-5 1-4 5 M3 21l5-5 M3 14l7 7',layers:'M12 3l9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5',lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3',back:'M19 12H5 M12 5l-7 7 7 7',crosshair:'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16 M12 2v6 M12 16v6 M2 12h6 M16 12h6',game:'M3 7h18v12H3z M7 11v4 M5 13h4 M16 12h.1 M19 15h.1',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 6v6l4 2',percent:'M5 19 19 5 M7 4a3 3 0 1 0 0 6 3 3 0 1 0 0-6 M17 14a3 3 0 1 0 0 6 3 3 0 1 0 0-6',user:'M12 4a3 3 0 1 0 0 6 3 3 0 1 0 0-6 M5 21v-2a7 7 0 0 1 14 0v2',settings:'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M5.6 18.4l2.1-2.1 M16.3 7.7l2.1-2.1 M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8',menu:'M4 6h16 M4 12h16 M4 18h16'};
  function ico(key){const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('class','gaf-icon');p.setAttribute('d',icons[key]||icons.chart);s.append(p);return s;}
  const items=[['Escenario','globe','index.html','#a9c4e2'],['Mi carrera','chart','mi-carrera.html','#83c9ff'],['Ranking','trophy','ranking.html','#f7ce68'],['Historial','history','historial.html','#b9a4ff'],['Espíritus','spark','espiritus.html','#57e0ce'],['Misiones','target',null,'#86efac'],['Competencias','swords',null,'#ff9c91'],['Colecciones','layers',null,'#ffb58d']];
  function navitem(item,short){const [label,key,url,color]=item,a=N(url?'a':'span','gaf-navitem'+(label==='Ranking'?' gaf-selected':''));a.style.setProperty('--item',color);if(url){a.href='https://geoarmy.tv/mundo-03/'+url;a.target='_top';if(label==='Ranking')a.setAttribute('aria-current','page');}else{a.setAttribute('aria-disabled','true');a.title='Próximamente';}a.append(ico(key),N('span','',short||label));if(!url)a.append(ico('lock'));return a;}
  
const style=N('style');style.id='gaf-ranking-graphite-css';style.textContent="body.gaf-graphite{color-scheme:dark;margin:0;background:#0b111b;color:#f1f4f8;font:14px/1.45 Inter,system-ui,sans-serif;overflow-x:hidden}\n.gaf-graphite *{box-sizing:border-box}\n.gaf-graphite .m3f-world{--bg:#0b111b;--nav:#101725;--surface:#172233;--line:#2c3b50;--text:#f1f4f8;--muted:#aab8cd;position:relative;overflow:visible;min-height:100vh;height:auto;display:block;background:var(--bg);padding-left:216px}\n.gaf-graphite .v3-stars{display:none}\n.gaf-graphite .gaf-icon{width:19px;height:19px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}\n.gaf-graphite .gaf-nav{position:fixed;inset:0 auto 0 0;width:216px;z-index:20;display:flex;flex-direction:column;gap:22px;padding:23px 14px;background:#101725;border-right:1px solid #2c3b50;overflow:auto}\n.gaf-graphite .gaf-brand{display:flex;align-items:center;gap:10px;padding:0 8px;color:#f1f4f8;text-decoration:none}\n.gaf-graphite .gaf-brand img{width:38px;height:38px;object-fit:contain}\n.gaf-graphite .gaf-brand strong,.gaf-graphite .gaf-brand small{display:block;line-height:1.3}\n.gaf-graphite .gaf-brand small{font-size:10px;letter-spacing:.06em;color:#9fb4ca;margin-top:3px}\n.gaf-graphite .gaf-navlabel{padding:0 10px 8px;font-size:10px;color:#9baac0;letter-spacing:.12em;font-weight:700}\n.gaf-graphite .gaf-navitem{display:flex;align-items:center;gap:10px;padding:11px 10px;margin:2px 0;border-radius:7px;min-height:42px;text-decoration:none;color:#b9c7d8;font-size:13px;font-weight:600;white-space:nowrap}\n.gaf-graphite .gaf-navitem svg{color:var(--item,#8ca9c4)}\n.gaf-graphite .gaf-navitem[aria-disabled=true]{color:#8997ab;cursor:default}\n.gaf-graphite .gaf-navitem[aria-disabled=true] svg:last-child{width:13px;height:13px;margin-left:auto}\n.gaf-graphite .gaf-navitem.gaf-selected{background:#382f24;color:#f7ce68;box-shadow:inset 3px 0 #f7ce68}\n.gaf-graphite a.gaf-navitem:hover{background:#1b293a;color:#fff}\n.gaf-graphite .gaf-navfoot{margin-top:auto;border-top:1px solid #2c3b50;padding-top:10px}\n.gaf-graphite .gaf-mobile{display:none}\n.gaf-graphite .m3f-world .v3-nav{position:relative;inset:auto;transform:none;width:100%;height:auto;min-height:58px;background:#101725;border:0;border-bottom:1px solid #2c3b50;box-shadow:none;backdrop-filter:none;z-index:5}\n.gaf-graphite .v3-nav-inner{max-width:none;min-height:58px;padding:8px 24px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}\n.gaf-graphite .v3-logo{color:#f1f4f8;font:700 14px Inter,system-ui,sans-serif;text-decoration:none}\n.gaf-graphite .v3-logo-mark img{height:30px;width:30px;object-fit:contain}\n.gaf-graphite .v3-wordmark{font:700 13px Inter,system-ui,sans-serif;letter-spacing:.06em}\n.gaf-graphite .v3-auth{display:flex;flex-wrap:wrap;gap:6px;align-items:center}\n.gaf-graphite .v3-join-btn{background:#182333;border:1px solid #33445a;border-radius:6px;padding:7px 9px;min-height:34px;color:#cedbec!important;box-shadow:none;font:600 11px Inter,system-ui,sans-serif;text-decoration:none;white-space:nowrap}\n\n.gaf-graphite .m3f-ranking{--c:#f7ce68;--c-rgb:247,206,104;--gold:#f7ce68;--silver:#c4d2e4;--bronze:#e1a47a;--panel:#172233;--line:#2c3b50;--txt:#f1f4f8;--dim:#aab8cd;display:block;position:relative;width:100%;max-width:1480px;margin:0 auto;padding:24px 28px 36px;min-width:0}\n.gaf-graphite .m3f-toprow{margin-bottom:8px}\n.gaf-graphite .m3f-back{background:none;border:0;box-shadow:none;backdrop-filter:none;padding:0;color:#aab8cd;min-height:30px;font:600 12px Inter,system-ui,sans-serif}\n.gaf-graphite .m3f-hero{background:none;border:0;box-shadow:none;padding:0;margin:0 0 17px;gap:12px;align-items:center}\n.gaf-graphite .m3f-hero-id{gap:10px}\n.gaf-graphite .m3f-avatar-trophy{width:42px;height:42px;border-radius:9px;background:#382f24;border:1px solid #65512e;color:#f7ce68;box-shadow:none}\n.gaf-graphite .m3f-avatar-trophy svg{width:25px;height:25px}\n.gaf-graphite .m3f-eyebrow{font:700 10px Inter,system-ui,sans-serif;color:#f7ce68;letter-spacing:.12em;margin:0 0 5px}\n.gaf-graphite .m3f-hero-title{font:750 32px/1.1 Inter,system-ui,sans-serif;letter-spacing:-.045em;color:#f1f4f8}\n.gaf-graphite .m3f-hero .m3f-account{font:400 12px/1.45 Inter,system-ui,sans-serif;color:#aab8cd;letter-spacing:0;margin:5px 0 0}\n.gaf-graphite .gaf-heroactions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}\n.gaf-graphite .m3f-chips{justify-content:flex-start;gap:5px}\n.gaf-graphite .m3f-chip{font:600 11px/1.3 Inter,system-ui,sans-serif;letter-spacing:0;border-radius:5px;padding:4px 6px;white-space:normal;max-width:100%}\n.gaf-graphite .m3f-banner{background:#162334;border-radius:8px;margin:0 0 12px;padding:11px 13px}\n.gaf-graphite .m3f-card{background:#172233;border:1px solid #2c3b50;border-radius:10px;box-shadow:none;min-width:0}\n.gaf-graphite .m3f-btn{min-height:40px;border-radius:7px;padding:8px 12px;font:650 12px Inter,system-ui,sans-serif;letter-spacing:0;box-shadow:none;text-decoration:none}\n.gaf-graphite .m3f-btn-ghost{background:#202e40;border-color:#3a4d63;color:#edf5ff}\n.gaf-graphite .m3f-btn-primary{background:#f7ce68;color:#20180b;border-color:#f7ce68;box-shadow:none}\n.gaf-graphite .m3f-rk-controls{display:flex;flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;background:#141e2d;padding:10px;margin:0 0 14px}\n.gaf-graphite .m3f-rk-metrics{flex:1 1 490px;width:auto;min-width:0;background:none;border:0;padding:0;gap:4px}\n.gaf-graphite .m3f-rk-metrics .m3f-tab{display:flex;align-items:center;justify-content:center;gap:6px;flex:0 1 auto;min-height:39px;padding:7px 10px;border:1px solid transparent;border-radius:6px;font:650 12px/1.2 Inter,system-ui,sans-serif;color:#aab8cd;white-space:normal}\n.gaf-graphite .m3f-tab .gaf-icon{width:17px;height:17px;color:var(--metric)}\n.gaf-graphite .m3f-rk-metrics .m3f-tab.is-on{background:#3b3225;color:#f7ce68;border-color:#65512e;box-shadow:none}\n.gaf-graphite .m3f-rk-ctl-row{flex:0 1 auto;min-width:0;gap:8px}\n.gaf-graphite .m3f-rk-field{min-width:0;gap:4px}\n.gaf-graphite .m3f-input{width:100%;min-width:0;background-color:#101725;border:1px solid #3a4d63;border-radius:7px;font:600 12px Inter,system-ui,sans-serif;color:#eaf2ff;min-height:39px}\n.gaf-graphite .m3f-select{max-width:240px}\n.gaf-graphite .m3f-rk-note{flex-basis:100%;border-radius:6px;padding:7px 9px}\n.gaf-graphite .m3f-rk-results{display:grid;grid-template-columns:minmax(0,1fr) 292px;gap:14px;align-items:stretch;margin:0}\n.gaf-graphite #m3fRkPodium{grid-column:1;border:1px solid #2c3b50;border-radius:10px;background:#141e2c;padding:15px 16px;min-width:0}\n.gaf-graphite .m3f-sec-title,.gaf-graphite .m3f-card-title{display:flex;align-items:center;gap:7px;font:680 17px/1.25 Inter,system-ui,sans-serif;color:#f1f4f8;letter-spacing:-.02em;text-transform:none}\n.gaf-graphite .m3f-sec-title .gaf-icon{color:#f7ce68}\n.gaf-graphite .m3f-podium{grid-template-columns:minmax(0,1fr) minmax(0,1.15fr) minmax(0,1fr);grid-template-areas:\"p2 p1 p3\";gap:10px;align-items:end}\n.gaf-graphite .m3f-pod{--m:#c4d2e4;background:radial-gradient(ellipse at 50% 0%,color-mix(in srgb,var(--m) 13%,#182334),#182334 75%);border:1px solid #364558;border-top:2px solid var(--m);border-radius:9px;padding:14px 9px 11px;box-shadow:none;gap:5px;min-height:174px;overflow:hidden}\n.gaf-graphite .m3f-pod--1{--m:#f7ce68;min-height:203px;padding-top:17px;background:radial-gradient(ellipse at 50% 0%,#3d3426,#1b2636 77%);border-color:#705b37;border-top:3px solid #f7ce68}\n.gaf-graphite .m3f-pod--3{--m:#e1a47a}\n.gaf-graphite .m3f-pod.is-me{box-shadow:inset 0 0 0 1px #83c9ff}\n.gaf-graphite .m3f-pod .m3f-pod-medal{position:absolute;left:9px;top:9px;width:auto;height:auto;background:none;color:var(--m);font:750 13px Inter,system-ui,sans-serif;box-shadow:none}\n.gaf-graphite .gaf-pod-initial{display:grid;place-items:center;width:43px;height:43px;border-radius:10px;background:color-mix(in srgb,var(--m) 17%,#182334);border:1px solid color-mix(in srgb,var(--m) 45%,#223347);font:750 16px Inter,system-ui,sans-serif;color:var(--m);margin:0 auto 2px}\n.gaf-graphite .m3f-pod--1 .gaf-pod-initial{width:54px;height:54px;font-size:21px}\n.gaf-graphite .m3f-pod.is-vacant{opacity:1;min-height:140px;justify-content:center}\n.gaf-graphite .m3f-pod.is-vacant .m3f-pod-value{color:#aab8cd}\n.gaf-graphite .m3f-pod-name{font:700 14px/1.25 Inter,system-ui,sans-serif;min-width:0}\n.gaf-graphite .m3f-pod-value{color:var(--m);font:780 clamp(21px,2vw,29px)/1.1 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.045em;text-shadow:none}\n.gaf-graphite .m3f-pod--1 .m3f-pod-value{font-size:clamp(26px,2.6vw,36px)}\n.gaf-graphite .m3f-pod-unit{font:500 11px Inter,system-ui,sans-serif;text-transform:none;letter-spacing:0;color:#c0cada}\n.gaf-graphite .m3f-pod-sub{border-top:1px solid #344256;width:100%;padding-top:7px;margin-top:5px;font-size:10px}\n.gaf-graphite .m3f-pod-flags:empty{display:none}\n.gaf-graphite #m3fRkMe{grid-column:2;background:radial-gradient(ellipse at 100% 0%,#2a3a4d,transparent 65%),#182638;border:1px solid #3c5068;border-left:3px solid #83c9ff;border-radius:10px;padding:16px;min-width:0}\n.gaf-graphite .m3f-rk-me-main{gap:8px;flex-direction:column;align-items:flex-start}\n.gaf-graphite .m3f-rk-me-pos strong{font:780 38px/1 Inter,system-ui,sans-serif;color:#f7ce68;letter-spacing:-.05em;text-shadow:none}\n.gaf-graphite .m3f-rk-me-hash{font:700 23px Inter,system-ui,sans-serif;color:#f7ce68}\n.gaf-graphite .m3f-rk-me-val strong{font:750 20px Inter,system-ui,sans-serif;color:#f7ce68}\n.gaf-graphite .m3f-rk-mecard .m3f-btn{width:100%;white-space:normal}\n.gaf-graphite .m3f-rk-me{background:#203a52;color:#a0dfff;font:700 10px Inter,system-ui,sans-serif;letter-spacing:0;border-radius:4px}\n.gaf-graphite .gaf-selfidentity{display:flex;gap:8px;align-items:center;margin:0 0 10px;font-weight:700;overflow-wrap:anywhere}\n.gaf-graphite .gaf-selfstats{display:grid;grid-template-columns:1fr 1fr;gap:8px;border-top:1px solid #35465a;padding-top:10px;margin-top:12px}\n.gaf-graphite .gaf-selfstats div{font-size:10px;color:#aab8cd}\n.gaf-graphite .gaf-selfstats strong{display:block;font-size:15px;color:var(--metric);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}\n.gaf-graphite #m3fRkMeta{grid-column:1/-1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0}\n.gaf-graphite .m3f-kpi{grid-column:auto;background:#172233;border:1px solid #2c3b50;border-radius:8px;padding:11px 13px;gap:5px;box-shadow:none;min-width:0}\n.gaf-graphite .m3f-kpi::before{display:none}\n.gaf-graphite .m3f-kpi-label{display:flex;align-items:center;gap:6px;font:600 11px/1.2 Inter,system-ui,sans-serif;color:#aab8cd;letter-spacing:0;text-transform:none}\n.gaf-graphite .m3f-kpi-label .gaf-icon{width:15px;height:15px;color:var(--metric)}\n.gaf-graphite .m3f-kpi-value{font:730 21px/1.15 Inter,system-ui,sans-serif;letter-spacing:-.035em;color:var(--metric,#f1f4f8);font-variant-numeric:tabular-nums;text-shadow:none;overflow-wrap:anywhere}\n.gaf-graphite .m3f-kpi-date .m3f-kpi-value{font-size:clamp(13px,1.35vw,19px)}\n.gaf-graphite .m3f-kpi.is-empty .m3f-kpi-value{color:#aab8cd}\n.gaf-graphite .m3f-kpi-sub{font-size:11px}\n.gaf-graphite #m3fRkTableCard,.gaf-graphite #m3fRkState{grid-column:1/-1;min-width:0}\n.gaf-graphite .m3f-rk-tablecard{padding:0;overflow:hidden}\n.gaf-graphite .m3f-rk-tabletool{padding:14px 16px;gap:8px 14px;margin:0}\n.gaf-graphite .m3f-rk-search{max-width:300px;flex:1 1 200px}\n.gaf-graphite .m3f-rk-search input{padding-left:35px}\n.gaf-graphite .m3f-rk-count{font-size:12px}\n.gaf-graphite .m3f-rk-scroll{max-width:100%;overflow-x:auto;overscroll-behavior-inline:contain}\n.gaf-graphite .m3f-rk-table{border-collapse:collapse;border-spacing:0;font:600 13px Inter,system-ui,sans-serif;white-space:nowrap;font-variant-numeric:tabular-nums}\n.gaf-graphite .m3f-rk-table thead th{font:700 10px Inter,system-ui,sans-serif;letter-spacing:.04em;background:#111b29;padding:11px 12px;border-top:1px solid #2b3849}\n.gaf-graphite .m3f-rk-table thead th.is-active{color:#f7ce68;background:#2e2a24;box-shadow:inset 0 -2px #f7ce68}\n.gaf-graphite .m3f-rk-table tbody th,.gaf-graphite .m3f-rk-table tbody td{padding:11px 12px;background:transparent;border-top:1px solid #2b3849;border-bottom:0;border-radius:0}\n.gaf-graphite .m3f-rk-table tbody tr:nth-child(even){background:#1b283a}\n.gaf-graphite .m3f-rk-table tbody tr:hover{background:#26374c}\n.gaf-graphite .m3f-rk-table .c-pos{width:64px;min-width:48px}\n.gaf-graphite .m3f-rk-table .c-name{white-space:normal;min-width:130px}\n.gaf-graphite .m3f-rk-pos{font:750 15px Inter,system-ui,sans-serif}\n.gaf-graphite .m3f-rk-name-text{overflow-wrap:anywhere;min-width:0}\n.gaf-graphite .gaf-miniavatar{display:inline-grid;place-items:center;width:30px;height:30px;flex:none;border-radius:7px;background:#23374c;border:1px solid #3a526e;color:#a6d7f6;font:700 11px Inter,system-ui,sans-serif}\n.gaf-graphite .m3f-rk-table .c-stat:nth-child(3){color:#f7ce68}\n.gaf-graphite .m3f-rk-table .c-stat:nth-child(4){color:#ff9c91}\n.gaf-graphite .m3f-rk-table .c-stat:nth-child(5){color:#83c9ff}\n.gaf-graphite .m3f-rk-table .c-stat:nth-child(6){color:#b9a4ff}\n.gaf-graphite .m3f-rk-table .c-stat:nth-child(7){color:#acbbd1}\n.gaf-graphite .m3f-rk-table td.c-stat.is-active{background:#f7ce6809;color:#f7ce68;font-weight:750}\n.gaf-graphite .m3f-rk-table td.c-stat.is-absent{color:#aab8cd;font-weight:500}\n.gaf-graphite .m3f-rk-table tr.is-me>*{background:#20374d;border:0;border-top:1px solid #38546e}\n.gaf-graphite .m3f-rk-table tr.is-me>:first-child{box-shadow:inset 3px 0 #83c9ff}\n.gaf-graphite .m3f-rk-table tr.is-me:focus-visible>*{border-top-color:#a5e2ff;border-bottom:1px solid #a5e2ff}\n.gaf-graphite .m3f-rk-delta.is-up{--t:#86efac;--t-rgb:134,239,172}\n.gaf-graphite .m3f-rk-delta.is-down{--t:#ff9c91;--t-rgb:255,156,145}\n.gaf-graphite .gaf-rk-tablefoot{padding:10px 15px;border-top:1px solid #2c3b50;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11px;color:#aab8cd}\n.gaf-graphite .gaf-rk-columnbutton{display:none}\n.gaf-graphite #m3fRkState .m3f-empty,.gaf-graphite #m3fRkTableBody .m3f-empty{background:#172233;border:1px solid #2c3b50;border-radius:10px;margin:0;padding:38px 15px;min-height:150px}\n.gaf-graphite #m3fRkState .m3f-empty .m3f-ico{color:#f7ce68}\n.gaf-graphite .m3f-skel{animation:none;background:#2a394c}\n.gaf-graphite .m3f-rk-rules{margin-top:18px}\n.gaf-graphite .m3f-rk-rules details{padding:12px 14px;border:1px solid #2c3b50;border-radius:8px;background:#141e2d}\n.gaf-graphite .m3f-rk-rules summary{min-height:20px;color:#d9e3f0;font-size:12px}\n.gaf-graphite .m3f-fineprint{font-size:11px;color:#aab8cd}\n.gaf-graphite :is(a,button,summary,input,select,[tabindex]):focus-visible{outline:2px solid #a5e2ff;outline-offset:2px}\n@media(max-width:1100px){.gaf-graphite .m3f-rk-results{grid-template-columns:minmax(0,1fr)}.gaf-graphite #m3fRkPodium{grid-column:1;order:2}.gaf-graphite #m3fRkMe{grid-column:1;order:1}.gaf-graphite #m3fRkMeta{order:3}.gaf-graphite #m3fRkTableCard,.gaf-graphite #m3fRkState{order:4}.gaf-graphite .m3f-rk-me-main{flex-direction:row;align-items:center;gap:18px}.gaf-graphite .gaf-selfstats{grid-template-columns:repeat(4,minmax(0,1fr))}}\n@media(max-width:760px){.gaf-graphite .m3f-ranking{padding:16px 14px 92px}.gaf-graphite .m3f-hero-title{font-size:29px}.gaf-graphite .m3f-hero-id{flex:1 1 100%}.gaf-graphite .gaf-heroactions{justify-content:space-between;width:100%}.gaf-graphite .m3f-rk-metrics .m3f-tab{flex:1 1 calc(33.33% - 4px);padding:6px;min-height:42px;font-size:11px}.gaf-graphite .m3f-rk-ctl-row{width:100%;flex:1 1 100%}.gaf-graphite .m3f-rk-field{width:100%}.gaf-graphite .m3f-select{max-width:none}.gaf-graphite .m3f-rk-results{gap:10px}.gaf-graphite #m3fRkMeta{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.gaf-graphite .m3f-kpi-date .m3f-kpi-value{font-size:15px}.gaf-graphite #m3fRkPodium{padding:12px 10px}.gaf-graphite .m3f-podium{gap:6px}.gaf-graphite .m3f-pod{padding:24px 4px 8px;min-height:152px}.gaf-graphite .m3f-pod--1{padding-top:25px;min-height:175px}.gaf-graphite .m3f-pod-name{font-size:11px}.gaf-graphite .m3f-pod-value{font-size:21px}.gaf-graphite .m3f-pod--1 .m3f-pod-value{font-size:25px}.gaf-graphite .gaf-pod-initial{width:32px;height:32px;font-size:13px}.gaf-graphite .m3f-pod--1 .gaf-pod-initial{width:40px;height:40px;font-size:17px}.gaf-graphite .m3f-pod-sub,.gaf-graphite .m3f-pod-unit{font-size:9px}.gaf-graphite .m3f-rk-tabletool{padding:12px 10px}.gaf-graphite .m3f-rk-search{max-width:none;flex-basis:100%}.gaf-graphite .m3f-rk-table .c-name{min-width:0}.gaf-graphite .m3f-rk-table .c-pos{width:42px;min-width:36px}.gaf-graphite .m3f-rk-table thead th,.gaf-graphite .m3f-rk-table tbody th,.gaf-graphite .m3f-rk-table tbody td{padding:10px 7px}.gaf-graphite .gaf-miniavatar{width:25px;height:25px;font-size:10px}.gaf-graphite .gaf-rk-columnbutton{display:inline-flex;min-height:34px}.gaf-graphite .gaf-rk-expanded .m3f-rk-table :is(th,td).c-stat{display:table-cell!important}.gaf-graphite .gaf-rk-expanded .m3f-rk-table .c-name{min-width:140px}.gaf-graphite .gaf-rk-expanded .m3f-rk-table .c-stat{min-width:80px}.gaf-graphite .gaf-selfstats{grid-template-columns:1fr 1fr}}\n@media(min-width:421px) and (max-width:760px){.gaf-graphite .m3f-rk-table :is(th,td).gaf-rk-secondary{display:table-cell!important}}\n@media(max-width:360px){.gaf-graphite .m3f-ranking{padding-inline:10px}.gaf-graphite .m3f-rk-metrics .m3f-tab{font-size:10px}.gaf-graphite .m3f-rk-metrics .m3f-tab .gaf-icon,.gaf-graphite .m3f-rk-table .gaf-miniavatar{display:none}}\n.gaf-graphite [hidden]{display:none!important}\n\n@media(max-width:760px){.gaf-graphite .m3f-world{padding-left:0}.gaf-graphite .gaf-nav{display:none}.gaf-graphite .v3-nav-inner{padding:8px 14px}.gaf-graphite .v3-auth{gap:4px}.gaf-graphite .v3-join-btn{font-size:10px;padding:6px}.gaf-graphite .gaf-mobile{display:flex;align-items:stretch;justify-content:space-around;position:fixed;inset:auto 0 0;z-index:30;background:#101725;border-top:1px solid #2c3b50;padding:5px 2px max(5px,env(safe-area-inset-bottom));gap:1px}.gaf-graphite .gaf-mobile>.gaf-navitem,.gaf-graphite .gaf-mobile summary{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:0;flex:1;font-size:10px;min-height:46px;margin:0;padding:4px 2px;box-shadow:none}.gaf-graphite .gaf-mobile details{flex:1;min-width:0;position:static}.gaf-graphite .gaf-mobile summary{cursor:pointer;color:#b9c7d8;list-style:none}.gaf-graphite .gaf-mobile summary::-webkit-details-marker{display:none}.gaf-graphite .gaf-morelist{position:absolute;bottom:100%;right:6px;min-width:190px;background:#172233;border:1px solid #3a4b63;border-radius:9px;padding:6px;box-shadow:0 10px 30px #0006}}\n@media(prefers-reduced-motion:reduce){.gaf-graphite .m3f-btn,.gaf-graphite .m3f-tab,.gaf-graphite .m3f-rk-results{transition:none;animation:none}}";
document.head.append(style);document.body.classList.add('gaf-graphite');
  const sidebar=N('nav','gaf-nav');sidebar.setAttribute('aria-label','Secciones de Fortnite Infinite');
  const brand=N('a','gaf-brand');brand.href='https://geoarmy.tv/mundo-03/index.html';brand.target='_top';const img=N('img');img.src='https://geoarmy.tv/logo.png';img.alt='';const brandtext=N('div');brandtext.append(N('strong','','GEO ARMY'),N('small','','FORTNITE INFINITE'));brand.append(img,brandtext);sidebar.append(brand);
  const navlist=N('div');navlist.append(N('div','gaf-navlabel','MUNDO 03'));items.forEach(x=>navlist.append(navitem(x)));sidebar.append(navlist);const foot=N('div','gaf-navfoot'),back=N('a','gaf-navitem');back.href='https://geoarmy.tv/#inicio';back.target='_top';back.append(ico('back'),N('span','','Volver al universo'));foot.append(back);sidebar.append(foot);root.prepend(sidebar);
  const mobile=N('nav','gaf-mobile');mobile.setAttribute('aria-label','Secciones de Fortnite Infinite');[0,1,2,4].forEach((x,i)=>mobile.append(navitem(items[x],['Mundo','Carrera','Ranking','Espíritus'][i])));const details=N('details'),summary=N('summary');summary.append(ico('menu'),N('span','','Más'));const more=N('div','gaf-morelist');[3,5,6,7].forEach(i=>more.append(navitem(items[i])));const mb=back.cloneNode(true);more.append(mb);details.append(summary,more);mobile.append(details);root.append(mobile);
  
const hero=$('m3fHero'),actions=N('div','gaf-heroactions');
actions.append($('m3fChips'),$('m3fRkRefresh'));hero.append(actions);
const subtitle=hero.querySelector('.m3f-account');if(subtitle)subtitle.textContent='Clasificación competitiva de Fortnite Infinite · independiente del Ranking General.';
const results=$('m3fRkResults'),tableCard=$('m3fRkTableCard'),tableBody=$('m3fRkTableBody');
results.insertBefore($('m3fRkMeta'),tableCard);
const footnote=N('div','gaf-rk-tablefoot'),colBtn=N('button','m3f-btn m3f-btn-ghost gaf-rk-columnbutton','Ver todas las métricas');colBtn.type='button';colBtn.setAttribute('aria-expanded','false');colBtn.setAttribute('aria-controls','m3fRkTableBody');footnote.append(N('span','','— significa sin datos, no cero.'),colBtn);tableCard.append(footnote);
colBtn.addEventListener('click',()=>{let open=tableCard.classList.toggle('gaf-rk-expanded');colBtn.setAttribute('aria-expanded',String(open));colBtn.textContent=open?'Vista compacta':'Ver todas las métricas';});
const metrics={wins:['#f7ce68','trophy'],kills:['#ff9c91','crosshair'],matches:['#83c9ff','game'],kd:['#b9a4ff','chart'],time:['#acbbd1','clock']};
const summaries={'Participantes':['#83c9ff','user'],'Clasificados':['#f7ce68','trophy'],'Periodo':['#b9a4ff','layers'],'Última actualización':['#57e0ce','clock']};
const initial=s=>Array.from(s.trim()).slice(0,2).join('').toUpperCase();
function decorateTable(){
 const t=tableBody.querySelector('table');footnote.hidden=!t;if(!t)return;
 const active=t.querySelector('thead .is-active'),secondary=active&&active.cellIndex===5?2:5;
 t.querySelectorAll('tr').forEach(row=>{Array.from(row.cells).forEach((cell,i)=>{if(cell.classList.contains('c-stat'))cell.classList.toggle('gaf-rk-secondary',i===secondary);});const name=row.querySelector('.m3f-rk-name-text');if(name&&!row.querySelector('.gaf-miniavatar')){const avatar=N('span','gaf-miniavatar',initial(name.textContent));avatar.setAttribute('aria-hidden','true');name.before(avatar);}});
}
function decorate(){
 $('m3fRkMetrics').querySelectorAll('button').forEach(b=>{const m=metrics[b.id.replace('m3fRkTab-','')];if(m){b.style.setProperty('--metric',m[0]);if(!b.querySelector('.gaf-icon'))b.prepend(ico(m[1]));}});
 $('m3fRkMeta').querySelectorAll('.m3f-kpi').forEach(c=>{const l=c.querySelector('.m3f-kpi-label'),m=l&&summaries[l.textContent.trim()];if(m){c.style.setProperty('--metric',m[0]);if(!l.querySelector('.gaf-icon'))l.prepend(ico(m[1]));}});
 const podium=$('m3fRkPodium'),heading=podium.querySelector('h2');if(heading&&!heading.querySelector('.gaf-icon'))heading.prepend(ico('trophy'));
 podium.querySelectorAll('.m3f-pod').forEach(c=>{const name=c.querySelector('.m3f-pod-name-text');if(name&&!c.querySelector('.gaf-pod-initial')){const a=N('span','gaf-pod-initial',initial(name.textContent));a.setAttribute('aria-hidden','true');const medal=c.querySelector('.m3f-pod-medal');if(medal)medal.after(a);}});
 decorateTable();
 const self=$('m3fRkMe'),title=self.querySelector('h2');if(title&&!title.querySelector('.gaf-icon'))title.prepend(ico('user'));
 const row=tableBody.querySelector('tr.is-me'),rank=self.querySelector('.m3f-rk-me-main');
 if(row&&rank&&!self.querySelector('.gaf-selfidentity')){const name=row.querySelector('.m3f-rk-name-text');if(name){const identity=N('div','gaf-selfidentity'),a=N('span','gaf-miniavatar',initial(name.textContent));a.setAttribute('aria-hidden','true');identity.append(a,N('span','',name.textContent));rank.before(identity);}const stats=N('div','gaf-selfstats');[['Victorias',2,'wins'],['K/D',5,'kd'],['Eliminaciones',3,'kills'],['Partidas',4,'matches']].forEach(([label,i,key])=>{const cell=row.cells[i];if(cell){const d=N('div','',label);d.style.setProperty('--metric',metrics[key][0]);d.append(N('strong','',cell.textContent));stats.append(d);}});const b=self.querySelector('button');if(b)b.before(stats);else self.append(stats);}
}
document.addEventListener('m3f:ranking-updated',decorate);
// El buscador reemplaza la tabla sin emitir el evento general.
const observer=new MutationObserver(()=>{observer.disconnect();try{decorateTable();}finally{observer.observe(tableBody,{childList:true});}});observer.observe(tableBody,{childList:true});
decorate();

})();
