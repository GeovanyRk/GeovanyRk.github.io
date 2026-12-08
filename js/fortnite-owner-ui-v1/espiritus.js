/* GEO ARMY · Mundo 03 · Espíritus · vista protegida OWNER (paquete generado por tools/build-owner-espiritus.py; no editar a mano). */
;/* js/m3f-ui.js */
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

;/* js/fortnite-espiritus.js */
/* Mundo 03 — Fortnite · Lógica de la colección de ESPÍRITUS (sin DOM, apta para producción).
   El catálogo vive en un JSON independiente (mundo-03/data/espiritus.json): añadir espíritus, variantes o temporadas = editar ese
   archivo y subir las imágenes; la página (HTML/CSS/JS) no cambia. Este módulo normaliza el catálogo de forma defensiva y calcula el
   progreso. NO consulta estadísticas de Fortnite ni ninguna API.

   CATÁLOGO (schema 1, 2 o 3; el 2 y el 3 solo AÑADEN campos opcionales) = {
     schema: 1|2|3, updated?: 'YYYY-MM-DD', legal?: { disclaimer },
     generations?: [{ id, label, note?, current? }],                   // (schema 3) generaciones de espíritus; el orden de la lista es el orden de la interfaz. NO hay lista por defecto

     variants?: [{ id, label, prefix?, color? }],                      // variantes que existen; NO hay lista por defecto: un espíritu solo puede usar variantes declaradas aquí
     rarities?: [{ id, label, color? }],                               // (schema 2) rarezas que existen; si no se declaran, «rarity» se muestra tal cual
     seasons: [{
       id, label, status?: 'available' | 'coming_soon', message?,      // sin espíritus ⇒ «próxima actualización» (nunca se inventan)
       imageCredit?: { owner, source, permission, checked },
       calendar?: [{ id, type: 'release'|'return'|'leave', date: 'YYYY-MM-DD', spirit, variant?, note?, source? }],   // (schema 3) calendario de lanzamientos y regresos: SOLO fechas confirmadas por Epic
       spirits: [{ id, name, <info>, variants: [{ variant, image?, name?, id?, <info> }] }]
     }]
   }
   <info> (schema 2, TODO opcional; lo que falta se OMITE en la ficha, nunca se inventa; lo de la variante prevalece sobre lo del espíritu):
     rarity, ability (texto o {name, text}), obtain (método de obtención), location (si corresponde), added ('YYYY-MM-DD'),
     availability ('available' Disponible | 'upcoming' Próximamente | 'retired' Retirado temporalmente | heredados: 'limited', 'unavailable'), availabilityNote,
     generation (id de «generations», schema 3).
   Cada combinación espíritu + variante es UNA tarjeta (item) con su propio «conseguido» y «dominado».

   PERSISTENCIA POR USUARIO: la colección se guarda en la cuenta de GEO ARMY como FILAS independientes por (temporada, espíritu, variante)
   {season, spirit, variant, owned, mastered, rev} — NO por id de tarjeta ni por posición en el catálogo. Un cambio de catálogo (añadir,
   reordenar, renombrar el texto, retirar) nunca borra progreso: las filas de elementos que el catálogo ya no tiene se CONSERVAN (huérfanas).
   REGLA DE ORO DEL CATÁLOGO: nunca cambiar el id de una temporada, espíritu o variante ya publicada (ver docs/ESPIRITUS-PROGRESO.md).

   PROGRESO EN MEMORIA (lo marca el usuario a mano): { schema:1, savedAt, seasons: { [seasonId]: { owned:[itemId…], mastered:[itemId…], wished:[itemId…] } } }
   Reglas: dominar implica tenerlo (dominado ⇒ conseguido); quitar «conseguido» quita también «dominado»; la LISTA DE DESEOS es de lo que aún no
   se tiene (conseguido ⇒ ya no está en deseos; se aplica igual en el servidor). Los ids que ya no existen
   en el catálogo se ignoran (no se pierde nada al añadir o reordenar). */
(function (root) {
  'use strict';
  var E = {};
  var ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
  var COLOR_RE = /^#[0-9a-f]{6}$/i;
  var IMG_RE = /^[A-Za-z0-9_\-][A-Za-z0-9_\-./]*\.(webp|png|jpg|jpeg|avif)$/i;   // solo rutas relativas a mundo-03/, sin «..» ni esquemas

  function str(v, max) { return typeof v === 'string' ? v.trim().slice(0, max || 200) : ''; }
  /* Ruta pública de una imagen del catálogo. En el sitio normal las rutas son relativas; en la vista protegida OWNER (iframe aislado) se define window.GAF_ASSET_BASE con la URL absoluta. */
  /* Aviso oficial exigido por la Fan Content Policy de Epic (cláusula 1.10). Debe mostrarse tal cual, en inglés; el aviso en español va aparte. */
  E.EPIC_NOTICE_EN = 'Portions of the materials used are trademarks and/or copyrighted works of Epic Games, Inc. All rights reserved by Epic. This material is not official and is not endorsed by Epic.';
  E.assetUrl = function (path) { return path ? String((typeof window !== 'undefined' && window.GAF_ASSET_BASE) || '') + path : path; };
  E.normText = function (s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); };

  var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  function validDate(v) { if (typeof v !== 'string' || !DATE_RE.test(v)) return false; var d = new Date(v + 'T00:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === v; }
  E.AVAILABILITY = [
    { id: 'available', label: 'Disponible' }, { id: 'upcoming', label: 'Próximamente' }, { id: 'retired', label: 'Retirado temporalmente' },
    { id: 'limited', label: 'Tiempo limitado', legacy: true }, { id: 'unavailable', label: 'No disponible', legacy: true }
  ];
  /** Los tres indicadores oficiales (el SpriteDeck de Epic habla de lo que llega a «la bóveda» y de lo que sale de ella). Los otros dos se conservan por compatibilidad. */
  E.AVAILABILITY_MAIN = ['available', 'upcoming', 'retired'];
  E.CALENDAR_TYPES = [
    { id: 'release', label: 'Llega' }, { id: 'return', label: 'Regresa' }, { id: 'leave', label: 'Se retira temporalmente' }
  ];
  var CAL = {}; E.CALENDAR_TYPES.forEach(function (c) { CAL[c.id] = c.label; });
  var HTTPS_RE = /^https:\/\/[^\s]{4,290}$/;
  var AVAIL = {}; E.AVAILABILITY.forEach(function (a) { AVAIL[a.id] = a.label; });
  var MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  E.formatDate = function (iso) { return validDate(iso) ? Number(iso.slice(8)) + ' ' + MONTHS[Number(iso.slice(5, 7)) - 1] + ' ' + iso.slice(0, 4) : ''; };
  /** Campos informativos de un espíritu o de una variante (todos opcionales): solo se devuelven los que vienen en el JSON y son válidos. */
  function readInfo(o) {
    var r = {}; if (!o || typeof o !== 'object') return r;
    var rar = str(o.rarity, 40); if (rar) r.rarity = rar;
    var ab = o.ability;
    if (typeof ab === 'string') { if (str(ab, 500)) r.ability = { name: '', text: str(ab, 500) }; }
    else if (ab && typeof ab === 'object') { var an = str(ab.name, 60), at = str(ab.text, 500); if (an || at) r.ability = { name: an, text: at }; }
    var ob = str(o.obtain, 500); if (ob) r.obtain = ob;
    var pe = str(o.personalities, 200); if (pe) r.personalities = pe;   // texto ya redactado por el importador (solo informativo)
    var stp = str(o.stamps, 200); if (stp) r.stamps = stp;
    var lo = str(o.location, 200); if (lo) r.location = lo;
    if (validDate(o.added)) r.added = o.added;
    if (typeof o.availability === 'string' && AVAIL[o.availability]) r.availability = o.availability;
    var an2 = str(o.availabilityNote, 200); if (an2) r.availabilityNote = an2;
    if (typeof o.generation === 'string' && ID_RE.test(o.generation)) r.generation = o.generation;
    if (typeof o.source === 'string' && ID_RE.test(o.source)) r.source = o.source;   // id de una fuente declarada en «sources»
    return r;
  }

  function safeImage(v) {
    var s = str(v, 200);
    return s && IMG_RE.test(s) && s.indexOf('..') < 0 ? s : null;
  }

  /** Normaliza el catálogo. Lanza Error si no tiene la forma mínima; descarta entradas inválidas sin romper el resto. */
  E.normalizeCatalog = function (raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.seasons)) throw new Error('catálogo inválido: falta «seasons»');
    var seenV = {}, variants = [];
    (Array.isArray(raw.variants) ? raw.variants : []).forEach(function (v) {
      if (!v || typeof v !== 'object' || !ID_RE.test(String(v.id || '')) || seenV[v.id]) return;
      seenV[v.id] = true;
      variants.push({ id: v.id, label: str(v.label, 30) || v.id, prefix: typeof v.prefix === 'string' ? v.prefix.slice(0, 20) : '', color: COLOR_RE.test(v.color || '') ? v.color : null, effect: str(v.effect, 300), source: typeof v.source === 'string' && ID_RE.test(v.source) ? v.source : '', order: variants.length });
    });
    // Procedencia de los datos: cada fuente se declara una vez y cada dato la referencia por id. Una referencia a una fuente no declarada se descarta.
    var sources = [], srcById = {};
    (Array.isArray(raw.sources) ? raw.sources : []).forEach(function (x) {
      if (!x || typeof x !== 'object' || !ID_RE.test(String(x.id || '')) || srcById[x.id]) return;
      srcById[x.id] = { id: x.id, label: str(x.label, 140) || x.id, url: typeof x.url === 'string' && HTTPS_RE.test(x.url.trim()) ? x.url.trim() : '', date: validDate(x.date) ? x.date : '', note: str(x.note, 600) }; sources.push(srcById[x.id]);
    });
    var vById = {}; variants.forEach(function (v) { vById[v.id] = v; if (v.source && !srcById[v.source]) v.source = ''; v.sourceLabel = v.source ? srcById[v.source].label : ''; });
    var rarities = [], rById = {};
    (Array.isArray(raw.rarities) ? raw.rarities : []).forEach(function (r) {
      if (!r || typeof r !== 'object' || !ID_RE.test(String(r.id || '')) || rById[r.id]) return;
      rById[r.id] = { id: r.id, label: str(r.label, 30) || r.id, color: COLOR_RE.test(r.color || '') ? r.color : null }; rarities.push(rById[r.id]);
    });

    var generations = [], gById = {};
    (Array.isArray(raw.generations) ? raw.generations : []).forEach(function (g) {
      if (!g || typeof g !== 'object' || !ID_RE.test(String(g.id || '')) || gById[g.id]) return;
      gById[g.id] = { id: g.id, label: str(g.label, 40) || g.id, note: str(g.note, 200), current: g.current === true, order: generations.length }; generations.push(gById[g.id]);
    });

    var resolveInfo = function (inf) {
      if (inf.rarity) { var rr = rById[inf.rarity]; inf.rarityLabel = rr ? rr.label : inf.rarity; inf.rarityColor = rr ? rr.color : null; }
      if (inf.generation) { var gg = gById[inf.generation]; if (gg) { inf.generationLabel = gg.label; inf.generationCurrent = gg.current; } else delete inf.generation; }   // una generación no declarada no se inventa
      if (inf.source) { var sc = srcById[inf.source]; if (sc) { inf.sourceLabel = sc.label; inf.sourceUrl = sc.url; } else delete inf.source; }
      return inf;
    };
    var seenS = {}, seasons = [];
    raw.seasons.forEach(function (s) {
      if (!s || typeof s !== 'object' || !ID_RE.test(String(s.id || '')) || seenS[s.id]) return;
      seenS[s.id] = true;
      var seenSp = {}, seenIt = {}, seenSV = {}, spirits = [], items = [], pending = [];
      (Array.isArray(s.spirits) ? s.spirits : []).forEach(function (sp) {
        if (!sp || typeof sp !== 'object' || !ID_RE.test(String(sp.id || '')) || seenSp[sp.id] || !str(sp.name, 60)) return;
        seenSp[sp.id] = true;
        var spirit = { id: sp.id, name: str(sp.name, 60), itemIds: [] }, spInfo = readInfo(sp);
        (Array.isArray(sp.variants) ? sp.variants : []).forEach(function (iv) {
          if (!iv || typeof iv !== 'object' || !vById[iv.variant]) return;          // una variante que el catálogo no declara no se inventa
          var v = vById[iv.variant], id = ID_RE.test(String(iv.id || '')) ? iv.id : sp.id + '-' + v.id;
          if (seenIt[id] || seenSV[sp.id + '|' + v.id]) return;       // la clave de persistencia (temporada, espíritu, variante) es única
          seenIt[id] = true; seenSV[sp.id + '|' + v.id] = true;
          var item = { id: id, spiritId: sp.id, spiritName: spirit.name, variant: v.id, variantLabel: v.label,
            name: str(iv.name, 80) || (v.prefix + spirit.name), image: safeImage(iv.image), order: items.length };
          var inf = Object.assign({}, spInfo, readInfo(iv));                // lo de la variante prevalece; lo ausente NO se inventa
          resolveInfo(inf);
          item.info = inf; item.generation = inf.generation || null; item.availability = inf.availability || null;
          items.push(item); spirit.itemIds.push(id);
        });
        if (spirit.itemIds.length) spirits.push(spirit);
        // Espíritu anunciado SIN combinación espíritu–variante confirmada: se muestra como pendiente, no tiene tarjeta y no se puede guardar su progreso.
        else pending.push({ id: sp.id, name: spirit.name, info: resolveInfo(Object.assign({}, spInfo)) });
      });
      // Calendario de lanzamientos y regresos: solo entradas con fecha válida que apuntan a un espíritu (y variante) del catálogo; el resto se descarta.
      var calendar = [], seenCal = {};
      (Array.isArray(s.calendar) ? s.calendar : []).forEach(function (c) {
        if (!c || typeof c !== 'object' || !ID_RE.test(String(c.id || '')) || seenCal[c.id] || !CAL[c.type] || !validDate(c.date) || !seenSp[c.spirit]) return;
        var ids = items.filter(function (it) { return it.spiritId === c.spirit && (!c.variant || it.variant === c.variant); }).map(function (it) { return it.id; });
        if (!ids.length) return;
        seenCal[c.id] = true;
        calendar.push({ id: c.id, type: c.type, typeLabel: CAL[c.type], date: c.date, spiritId: c.spirit, variant: c.variant || null, itemIds: ids,
          note: str(c.note, 200), source: typeof c.source === 'string' && HTTPS_RE.test(c.source.trim()) ? c.source.trim() : '', order: calendar.length });
      });
      calendar.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.order - b.order; });
      var credit = s.imageCredit && typeof s.imageCredit === 'object' ? {
        owner: str(s.imageCredit.owner, 80), source: str(s.imageCredit.source, 300), permission: str(s.imageCredit.permission, 400), checked: str(s.imageCredit.checked, 20)
      } : null;
      seasons.push({
        id: s.id, label: str(s.label, 40) || s.id,
        // sin espíritus ⇒ próxima actualización, aunque el JSON diga «available»: no se muestra una colección vacía como si fuera real
        status: s.status === 'coming_soon' || !items.length ? 'coming_soon' : 'available',
        message: str(s.message, 300), imageCredit: credit, spirits: spirits, items: items, calendar: calendar, pending: pending
      });
    });
    return {
      schema: raw.schema === 3 ? 3 : raw.schema === 2 ? 2 : 1, generations: generations, updated: str(raw.updated, 20), rarities: rarities, disclaimer: raw.legal && typeof raw.legal.disclaimer === 'string' ? raw.legal.disclaimer.trim().slice(0, 500) : '',
      variants: variants, sources: sources, seasons: seasons
    };
  };

  /* ---------- progreso ---------- */
  E.emptyProgress = function () { return { schema: 1, savedAt: null, seasons: {} }; };
  function bucket(p, sid) { var b = (p.seasons[sid] = p.seasons[sid] || { owned: {}, mastered: {}, wished: {} }); if (!b.wished) b.wished = {}; return b; }
  E.cloneProgress = function (p) {
    var c = { schema: 1, savedAt: p.savedAt || null, seasons: {} };
    Object.keys(p.seasons).forEach(function (sid) { c.seasons[sid] = { owned: Object.assign({}, p.seasons[sid].owned), mastered: Object.assign({}, p.seasons[sid].mastered), wished: Object.assign({}, p.seasons[sid].wished || {}) }; });
    return c;
  };
  E.isOwned = function (p, sid, id) { var b = p.seasons[sid]; return !!(b && b.owned[id]); };
  E.isMastered = function (p, sid, id) { var b = p.seasons[sid]; return !!(b && b.mastered[id]); };
  E.isWished = function (p, sid, id) { var b = p.seasons[sid]; return !!(b && b.wished && b.wished[id]); };
  E.setOwned = function (p, sid, id, on) {
    var b = bucket(p, sid);
    if (on) { b.owned[id] = true; delete b.wished[id]; }                                // lo que ya se tiene deja de estar en la lista de deseos
    else { delete b.owned[id]; delete b.mastered[id]; }                                 // sin «conseguido» no puede haber «dominado»
  };
  E.setMastered = function (p, sid, id, on) {
    var b = bucket(p, sid);
    if (on) { b.mastered[id] = true; b.owned[id] = true; delete b.wished[id]; } else delete b.mastered[id];  // dominar implica tenerlo
  };
  /** Lista de deseos: solo de lo que aún NO se tiene (devuelve false si ya está conseguido y no cambia nada). */
  E.setWished = function (p, sid, id, on) {
    var b = bucket(p, sid);
    if (on) { if (b.owned[id]) return false; b.wished[id] = true; } else delete b.wished[id];
    return true;
  };
  /** Todo marcado o desmarcado para una lista de items (acciones masivas). */
  E.setManyOwned = function (p, sid, ids, on) { ids.forEach(function (id) { E.setOwned(p, sid, id, on); }); };

  function knownIds(catalog) {
    var out = {};
    catalog.seasons.forEach(function (s) { out[s.id] = {}; s.items.forEach(function (i) { out[s.id][i.id] = true; }); });
    return out;
  }
  /** Convierte el progreso a texto JSON (solo ids conocidos, ordenados: salida estable para comparar y guardar). */
  E.serializeProgress = function (p, catalog, savedAt) {
    var known = knownIds(catalog), out = { schema: 1, savedAt: savedAt || p.savedAt || null, seasons: {} };
    catalog.seasons.forEach(function (s) {
      var b = p.seasons[s.id]; if (!b) return;
      var owned = s.items.filter(function (i) { return b.owned[i.id] || b.mastered[i.id]; }).map(function (i) { return i.id; });
      var mastered = s.items.filter(function (i) { return b.mastered[i.id]; }).map(function (i) { return i.id; });
      var wished = s.items.filter(function (i) { return b.wished && b.wished[i.id] && !b.owned[i.id] && !b.mastered[i.id]; }).map(function (i) { return i.id; });
      if (owned.length || mastered.length || wished.length) { out.seasons[s.id] = { owned: owned, mastered: mastered }; if (wished.length) out.seasons[s.id].wished = wished; }
    });
    void known;
    return JSON.stringify(out);
  };
  /** Lee el progreso guardado. Tolerante: texto vacío o corrupto ⇒ progreso vacío (y `corrupt:true`). */
  E.parseProgress = function (text, catalog) {
    var p = E.emptyProgress();
    if (text === null || text === undefined || text === '') return { progress: p, corrupt: false };
    var raw;
    try { raw = JSON.parse(text); } catch (e) { return { progress: p, corrupt: true }; }
    if (!raw || typeof raw !== 'object' || raw.schema !== 1 || !raw.seasons || typeof raw.seasons !== 'object') return { progress: p, corrupt: true };
    var known = knownIds(catalog);
    p.savedAt = typeof raw.savedAt === 'string' ? raw.savedAt.slice(0, 40) : null;
    Object.keys(raw.seasons).forEach(function (sid) {
      if (!known[sid] || !raw.seasons[sid]) return;
      var r = raw.seasons[sid];
      (Array.isArray(r.owned) ? r.owned : []).forEach(function (id) { if (known[sid][id]) E.setOwned(p, sid, id, true); });
      (Array.isArray(r.mastered) ? r.mastered : []).forEach(function (id) { if (known[sid][id]) E.setMastered(p, sid, id, true); });
      (Array.isArray(r.wished) ? r.wished : []).forEach(function (id) { if (known[sid][id]) E.setWished(p, sid, id, true); });
    });
    return { progress: p, corrupt: false };
  };
  E.sameProgress = function (a, b, catalog) { return E.serializeProgress(a, catalog, 'x') === E.serializeProgress(b, catalog, 'x'); };

  /* ---------- filas (persistencia por usuario / temporada / espíritu / variante) ---------- */
  E.rowKey = function (season, spirit, variant) { return season + '|' + spirit + '|' + variant; };
  function eachItem(catalog, fn) {
    catalog.seasons.forEach(function (s) { s.items.forEach(function (i) { fn(s, i, E.rowKey(s.id, i.spiritId, i.variant)); }); });
  }
  function setState(p, sid, id, owned, mastered, wished) {
    var b = bucket(p, sid); delete b.owned[id]; delete b.mastered[id]; delete b.wished[id];
    if (mastered) { b.mastered[id] = true; b.owned[id] = true; } else if (owned) b.owned[id] = true;
    else if (wished) b.wished[id] = true;                                                // conseguido ⇒ nunca en deseos
  }
  /** Filas del servidor → progreso en memoria + revisiones por fila + filas huérfanas (que el catálogo ya no tiene; se conservan). */
  E.rowsToProgress = function (rows, catalog) {
    var p = E.emptyProgress(), revs = {}, byKey = {}, known = {}, orphans = 0, latest = null;
    (Array.isArray(rows) ? rows : []).forEach(function (r) {
      if (!r || typeof r.season !== 'string' || typeof r.spirit !== 'string' || typeof r.variant !== 'string') return;
      byKey[E.rowKey(r.season, r.spirit, r.variant)] = r;
      if (typeof r.updated_at === 'string' && (!latest || r.updated_at > latest)) latest = r.updated_at;
    });
    eachItem(catalog, function (s, i, key) {
      known[key] = true; var r = byKey[key]; if (!r) return;
      revs[key] = Number(r.rev) || 0;
      setState(p, s.id, i.id, !!r.owned, !!r.mastered, !!r.wished);
    });
    Object.keys(byKey).forEach(function (k) { if (!known[k]) orphans++; });
    p.savedAt = latest;
    return { progress: p, revs: revs, orphans: orphans };
  };
  /** Cambios pendientes (guardado manual): solo las tarjetas que difieren de lo guardado. NUNCA incluye filas que el catálogo no conoce,
      así un guardado jamás toca ni borra el progreso de elementos retirados del catálogo. */
  E.diffRows = function (saved, draft, catalog, revs) {
    var out = [];
    eachItem(catalog, function (s, i, key) {
      var o0 = E.isOwned(saved, s.id, i.id), m0 = E.isMastered(saved, s.id, i.id), w0 = E.isWished(saved, s.id, i.id);
      var o1 = E.isOwned(draft, s.id, i.id), m1 = E.isMastered(draft, s.id, i.id), w1 = E.isWished(draft, s.id, i.id);
      if (o0 === o1 && m0 === m1 && w0 === w1) return;
      out.push({ season: s.id, spirit: i.spiritId, variant: i.variant, owned: o1, mastered: m1, wished: w1, base_rev: (revs && revs[key]) || 0 });
    });
    return out;
  };
  /** Aplica filas devueltas por el servidor (aplicadas o en conflicto) a un progreso en memoria y a sus revisiones. */
  E.applyRows = function (progress, revs, rows, catalog) {
    var idx = {};
    eachItem(catalog, function (s, i, key) { idx[key] = { sid: s.id, id: i.id }; });
    (rows || []).forEach(function (r) {
      var key = E.rowKey(r.season, r.spirit, r.variant), t = idx[key]; if (!t) return;
      setState(progress, t.sid, t.id, !!r.owned, !!r.mastered, !!r.wished); revs[key] = Number(r.rev) || 0;
    });
  };
  /** Rebase tras recargar del servidor con cambios locales pendientes: lo del servidor pasa a ser la base y se reaplican encima las
      marcas pendientes del usuario. Nada se pierde en silencio; si el servidor cambió una tarjeta que el usuario también tocó (con otro
      valor) se cuenta como conflicto y SE CONSERVA la marca del usuario para que la revise y vuelva a guardar. */
  E.rebase = function (oldSaved, draft, server, catalog) {
    var out = E.emptyProgress(), conflicts = 0, remote = 0;
    out.savedAt = server.savedAt || null;
    eachItem(catalog, function (s, i) {
      var o0 = E.isOwned(oldSaved, s.id, i.id), m0 = E.isMastered(oldSaved, s.id, i.id), w0 = E.isWished(oldSaved, s.id, i.id);
      var od = E.isOwned(draft, s.id, i.id), md = E.isMastered(draft, s.id, i.id), wd = E.isWished(draft, s.id, i.id);
      var os = E.isOwned(server, s.id, i.id), ms = E.isMastered(server, s.id, i.id), ws = E.isWished(server, s.id, i.id);
      var pending = od !== o0 || md !== m0 || wd !== w0, remoteChanged = os !== o0 || ms !== m0 || ws !== w0;
      if (remoteChanged) remote++;
      if (pending) { if (remoteChanged && (od !== os || md !== ms || wd !== ws)) conflicts++; setState(out, s.id, i.id, od, md, wd); }
      else setState(out, s.id, i.id, os, ms, ws);
    });
    return { draft: out, conflicts: conflicts, remoteChanges: remote };
  };

  /* ---------- estadísticas ---------- */
  /** Porcentaje legible: entero; nunca 100 % si falta alguno ni 0 % si hay alguno. */
  E.formatPct = function (n, total) {
    if (!total) return '—';
    var v = n / total * 100;
    if (n === total) return '100 %';
    if (n === 0) return '0 %';
    return Math.min(99, Math.max(1, Math.round(v))) + ' %';
  };
  E.seasonStats = function (season, p, catalog) {
    var st = { total: season.items.length, owned: 0, mastered: 0, wished: 0, byVariant: [], bySpirit: [] };
    var vs = {}, ss = {};
    catalog.variants.forEach(function (v) { vs[v.id] = { id: v.id, label: v.label, color: v.color, total: 0, owned: 0, mastered: 0 }; });
    season.spirits.forEach(function (sp) { ss[sp.id] = { id: sp.id, name: sp.name, total: 0, owned: 0, mastered: 0 }; });
    season.items.forEach(function (i) {
      var o = E.isOwned(p, season.id, i.id), m = E.isMastered(p, season.id, i.id);
      if (o) st.owned++; if (m) st.mastered++; if (E.isWished(p, season.id, i.id)) st.wished++;
      [vs[i.variant], ss[i.spiritId]].forEach(function (b) { if (!b) return; b.total++; if (o) b.owned++; if (m) b.mastered++; });
    });
    catalog.variants.forEach(function (v) { if (vs[v.id].total) st.byVariant.push(vs[v.id]); });
    season.spirits.forEach(function (sp) { st.bySpirit.push(ss[sp.id]); });
    return st;
  };

  /* ---------- búsqueda, filtros y orden ---------- */
  E.STATUSES = [
    { id: 'all', label: 'Todos' }, { id: 'owned', label: 'Conseguidos' }, { id: 'missing', label: 'Sin conseguir' },
    { id: 'mastered', label: 'Dominados' }, { id: 'notmastered', label: 'No dominados' }, { id: 'wished', label: 'En mi lista de deseos' }
  ];
  E.SORTS = [
    { id: 'catalog', label: 'Catálogo' }, { id: 'az', label: 'Nombre (A–Z)' }, { id: 'za', label: 'Nombre (Z–A)' },
    { id: 'owned', label: 'Conseguidos primero' }, { id: 'missing', label: 'Sin conseguir primero' }, { id: 'mastered', label: 'Dominados primero' }
  ];
  E.filterItems = function (season, p, f) {
    f = f || {};
    var q = E.normText(f.q), out = season.items.filter(function (i) {
      if (f.variant && f.variant !== 'all' && i.variant !== f.variant) return false;
      if (f.spirit && f.spirit !== 'all' && i.spiritId !== f.spirit) return false;
      if (f.generation && f.generation !== 'all' && (f.generation === 'none' ? i.generation : i.generation !== f.generation)) return false;
      if (f.availability && f.availability !== 'all' && (f.availability === 'unknown' ? i.availability : i.availability !== f.availability)) return false;
      var o = E.isOwned(p, season.id, i.id), m = E.isMastered(p, season.id, i.id);
      switch (f.status) {
        case 'owned': if (!o) return false; break;
        case 'missing': if (o) return false; break;
        case 'mastered': if (!m) return false; break;
        case 'notmastered':   // «No dominados» = conseguidos que todavía no se han dominado (lo que no se tiene NO cuenta)
        case 'unmastered': if (!o || m) return false; break;
        case 'wished': if (!E.isWished(p, season.id, i.id)) return false; break;
      }
      if (q && E.normText(i.name + ' ' + i.spiritName + ' ' + i.variantLabel).indexOf(q) < 0) return false;
      return true;
    });
    var rank = function (i, key) { return (key === 'mastered' ? (E.isMastered(p, season.id, i.id) ? 0 : 1) : key === 'owned' ? (E.isOwned(p, season.id, i.id) ? 0 : 1) : (E.isOwned(p, season.id, i.id) ? 1 : 0)); };
    var by = {
      az: function (a, b) { return E.normText(a.name).localeCompare(E.normText(b.name)) || a.order - b.order; },
      za: function (a, b) { return E.normText(b.name).localeCompare(E.normText(a.name)) || a.order - b.order; }
    };
    ['owned', 'missing', 'mastered'].forEach(function (k) { by[k] = function (a, b) { return rank(a, k) - rank(b, k) || a.order - b.order; }; });
    return out.sort(by[f.sort] || function (a, b) { return a.order - b.order; });
  };


  /** Generaciones y disponibilidades que realmente aparecen en una temporada (para no ofrecer filtros vacíos). */
  E.generationsIn = function (catalog, season) {
    var used = {}; season.items.forEach(function (i) { if (i.generation) used[i.generation] = true; });
    return catalog.generations.filter(function (g) { return used[g.id]; });
  };
  E.availabilityIn = function (season) {
    var used = {}, unknown = false; season.items.forEach(function (i) { if (i.availability) used[i.availability] = true; else unknown = true; });
    var out = E.AVAILABILITY.filter(function (a) { return used[a.id]; }).map(function (a) { return { id: a.id, label: a.label }; });
    if (unknown && out.length) out.push({ id: 'unknown', label: 'Sin indicar' });
    return out;
  };
  E.availabilityLabel = function (id) { return AVAIL[id] || ''; };
  /** Calendario ordenado por fecha. `today` ('YYYY-MM-DD') separa lo próximo de lo ya ocurrido; sin `today` todo se considera próximo. */
  /* Semana (lunes a domingo) de una fecha ISO. Aritmética en UTC: no depende de la zona horaria del navegador. */
  function weekStart(iso) {
    var t = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))), dow = (new Date(t).getUTCDay() + 6) % 7;
    return new Date(t - dow * 86400000).toISOString().slice(0, 10);
  }
  function addDays(iso, n) { return new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) + n * 86400000).toISOString().slice(0, 10); }
  E.weekStart = weekStart; E.addDays = addDays;
  /** Calendario semanal: agrupa las entradas fechadas por semana (lunes–domingo). Devuelve {weeks:[{start,end,current,entries}], past:[…]};
   *  «weeks» = semana en curso y futuras (cronológico); «past» = anteriores (la más reciente primero). Dentro de cada semana: por fecha y por tipo. */
  E.calendarWeeks = function (season, today) {
    var by = {}, order = { release: 0, return: 1, leave: 2 };
    (season.calendar || []).forEach(function (c) { var w = weekStart(c.date); (by[w] = by[w] || []).push(c); });
    var cur = today ? weekStart(today) : null;
    var weeks = Object.keys(by).sort().map(function (w) {
      var entries = by[w].slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (order[a.type] - order[b.type]); });
      return { start: w, end: addDays(w, 6), current: w === cur, entries: entries };
    });
    return { weeks: weeks.filter(function (w) { return !cur || w.start >= cur; }), past: weeks.filter(function (w) { return cur && w.start < cur; }).reverse() };
  };
  E.calendarView = function (season, today) {
    var up = [], past = [];
    (season.calendar || []).forEach(function (c) { (today && c.date < today ? past : up).push(c); });
    past.reverse(); return { upcoming: up, past: past };
  };
  E.itemCalendar = function (season, item) { return (season.calendar || []).filter(function (c) { return c.itemIds.indexOf(item.id) >= 0; }); };
  E.isoToday = function (d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };

  /* ---------- ficha individual ---------- */
  /** Datos de la ficha de un elemento, en orden de lectura. SOLO los que el catálogo trae: lo desconocido no aparece (ni «—», ni «N/D»). */
  E.itemFacts = function (item) {
    var i = item.info || {}, out = [];
    if (item.variantLabel) out.push({ key: 'variant', label: 'Variante', value: item.variantLabel, color: null });
    if (i.generationLabel) out.push({ key: 'generation', label: 'Generación', value: i.generationLabel });
    if (i.rarityLabel) out.push({ key: 'rarity', label: 'Rareza', value: i.rarityLabel, color: i.rarityColor || null });
    if (i.ability) out.push({ key: 'ability', label: 'Habilidad', name: i.ability.name, value: i.ability.text });
    if (i.obtain) out.push({ key: 'obtain', label: 'Método de obtención', value: i.obtain });
    if (i.personalities) out.push({ key: 'personalities', label: 'Personalidades', value: i.personalities });
    if (i.stamps) out.push({ key: 'stamps', label: 'Sellos', value: i.stamps });
    if (i.location) out.push({ key: 'location', label: 'Ubicación', value: i.location });
    if (i.added) out.push({ key: 'added', label: 'Fecha de incorporación', value: E.formatDate(i.added) });
    if (i.availability) out.push({ key: 'availability', label: 'Disponibilidad', value: AVAIL[i.availability], tone: i.availability, note: i.availabilityNote || '' });
    if (i.sourceLabel) out.push({ key: 'source', label: 'Fuente del dato', value: i.sourceLabel, href: i.sourceUrl || '' });
    return out;
  };

  /* ---------- compartir colección (solo PROGRESO GUARDADO; la lista nunca lleva identificadores de usuario) ---------- */
  E.SHARE_MODES = [
    { id: 'all', label: 'Mi colección completa', hint: 'Todos los espíritus de la temporada, con lo que ya tienes marcado.' },
    { id: 'missing', label: 'Espíritus que me faltan', hint: 'Los que todavía no has conseguido.' },
    { id: 'unmastered', label: 'Espíritus que me falta dominar', hint: 'Los que ya tienes pero aún no dominas.' },
    { id: 'wished', label: 'Mi lista de deseos', hint: 'Los espíritus que quieres conseguir.' }
  ];
  E.shareList = function (season, saved, mode) {
    return season.items.filter(function (i) {
      var o = E.isOwned(saved, season.id, i.id), m = E.isMastered(saved, season.id, i.id);
      return mode === 'missing' ? !o : mode === 'unmastered' ? (o && !m) : mode === 'wished' ? E.isWished(saved, season.id, i.id) : true;
    });
  };
  E.shareSummary = function (season, saved) {
    var total = season.items.length, o = 0, m = 0, w = 0;
    season.items.forEach(function (i) { if (E.isOwned(saved, season.id, i.id)) o++; if (E.isMastered(saved, season.id, i.id)) m++; if (E.isWished(saved, season.id, i.id)) w++; });
    return { total: total, owned: o, mastered: m, wished: w, ownedPct: E.formatPct(o, total), masteredPct: E.formatPct(m, total) };
  };

  /* ---------- identificadores estables (administrador) ---------- */
  /** Propone un id a partir de un nombre: minúsculas, sin acentos, guiones; cumple la misma regla que el servidor. */
  E.slugId = function (text) {
    var t = E.normText(text).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64).replace(/-+$/g, '');
    return t || '';
  };
  E.isValidId = function (id) { return typeof id === 'string' && ID_RE.test(id); };
  /** Compara los ids (temporada|espíritu|variante) de dos catálogos crudos: qué se añade y qué desaparece. */
  E.catalogKeys = function (raw) {
    var out = {};
    ((raw && raw.seasons) || []).forEach(function (s) { ((s && s.spirits) || []).forEach(function (sp) { ((sp && sp.variants) || []).forEach(function (v) {
      if (s && sp && v) out[s.id + '|' + sp.id + '|' + v.variant] = true; }); }); });
    return out;
  };
  E.diffCatalogIds = function (before, after) {
    var a = E.catalogKeys(before), b = E.catalogKeys(after);
    return { added: Object.keys(b).filter(function (k) { return !a[k]; }).sort(), removed: Object.keys(a).filter(function (k) { return !b[k]; }).sort() };
  };

  /* ---------- validación ESTRICTA del catálogo (administrador, paquete de revisión y validación del servidor) ----------
     normalizeCatalog es tolerante (la página nunca debe romperse); validateCatalog es el CONTRATO: todo lo que descarta en silencio
     aquí es un error o un aviso. opts: { onlySeasons: ['infinite-s1'], imageExists: function (ruta) → true|false|undefined } */
  var KNOWN = {
    root: ['schema', 'updated', '_comentario', 'legal', 'variants', 'rarities', 'generations', 'sources', 'stamps', 'seasons'],
    source: ['id', 'label', 'url', 'date', 'note'],
    variant: ['id', 'label', 'prefix', 'color', 'order', 'effect', 'source'], rarity: ['id', 'label', 'color'],
    season: ['id', 'label', 'status', 'message', 'imageCredit', 'calendar', 'spirits'], generation: ['id', 'label', 'note', 'current'], calendar: ['id', 'type', 'date', 'spirit', 'variant', 'note', 'source'], credit: ['owner', 'source', 'permission', 'checked'],
    spirit: ['id', 'name', 'variants', 'rarity', 'ability', 'obtain', 'location', 'added', 'availability', 'availabilityNote', 'generation', 'source', 'personalities', 'stamps'],
    item: ['variant', 'id', 'name', 'image', 'rarity', 'ability', 'obtain', 'location', 'added', 'availability', 'availabilityNote', 'generation', 'source', 'personalities', 'stamps']
  };
  E.CATALOG_LIMITS = { itemsPerSeason: 5000 };
  E.validateCatalog = function (raw, opts) {
    opts = opts || {}; var errors = [], warnings = [];
    var err = function (path, msg) { errors.push({ path: path, msg: msg }); }, warn = function (path, msg) { warnings.push({ path: path, msg: msg }); };
    var unknown = function (o, keys, path) { Object.keys(o).forEach(function (k) { if (keys.indexOf(k) < 0) warn(path + '.' + k, 'campo desconocido (¿error de escritura?): se ignora'); }); };
    var isObj = function (o) { return o && typeof o === 'object' && !Array.isArray(o); };
    var stats = { seasons: 0, spirits: 0, items: 0, imagesMissing: 0, imagesFound: 0 };
    if (!isObj(raw)) { err('$', 'el catálogo debe ser un objeto JSON'); return { errors: errors, warnings: warnings, stats: stats }; }
    if (raw.schema !== 1 && raw.schema !== 2 && raw.schema !== 3) err('schema', 'schema debe ser 1, 2 o 3');
    unknown(raw, KNOWN.root, '$');
    if (raw.updated != null && !validDate(raw.updated)) err('updated', 'fecha no válida (YYYY-MM-DD)');
    var vIds = {}, rIds = {}, srcIds = {};
    var checkId = function (id, path, what) {
      if (typeof id !== 'string' || !ID_RE.test(id)) { err(path, 'id de ' + what + ' no válido (solo letras, números, _ y -; 1–64; empieza por letra o número)'); return false; } return true; };
    if (raw.sources != null && !Array.isArray(raw.sources)) err('sources', 'debe ser una lista');
    (Array.isArray(raw.sources) ? raw.sources : []).forEach(function (x, n) {
      var p = 'sources[' + n + ']'; if (!isObj(x)) { err(p, 'debe ser un objeto'); return; } unknown(x, KNOWN.source, p);
      if (checkId(x.id, p + '.id', 'fuente')) { if (srcIds[x.id]) err(p + '.id', 'fuente duplicada: ' + x.id); srcIds[x.id] = true; }
      if (!str(x.label, 140)) err(p + '.label', 'la fuente necesita una etiqueta');
      if (x.url != null && (typeof x.url !== 'string' || !HTTPS_RE.test(x.url.trim()))) err(p + '.url', 'URL https no válida');
      if (x.date != null && !validDate(x.date)) err(p + '.date', 'fecha no válida (YYYY-MM-DD)');
      if (x.note != null && (typeof x.note !== 'string' || x.note.length > 600)) err(p + '.note', 'texto (máx. 600)');
    });
    if (raw.variants != null && !Array.isArray(raw.variants)) err('variants', 'debe ser una lista');
    (Array.isArray(raw.variants) ? raw.variants : []).forEach(function (v, n) {
      var p = 'variants[' + n + ']'; if (!isObj(v)) { err(p, 'debe ser un objeto'); return; } unknown(v, KNOWN.variant, p);
      if (checkId(v.id, p + '.id', 'variante')) { if (vIds[v.id]) err(p + '.id', 'variante duplicada: ' + v.id); vIds[v.id] = true; }
      if (!str(v.label, 30)) warn(p + '.label', 'sin etiqueta: se mostrará el id'); if (v.color != null && !COLOR_RE.test(v.color)) err(p + '.color', 'color debe ser #rrggbb');
      if (v.effect != null && (typeof v.effect !== 'string' || v.effect.length > 300)) err(p + '.effect', 'texto (máx. 300)');
      if (v.source != null && (typeof v.source !== 'string' || !srcIds[v.source])) err(p + '.source', 'fuente no declarada en «sources»: ' + String(v.source));
    });
    if (raw.rarities != null && !Array.isArray(raw.rarities)) err('rarities', 'debe ser una lista');
    (Array.isArray(raw.rarities) ? raw.rarities : []).forEach(function (r, n) {
      var p = 'rarities[' + n + ']'; if (!isObj(r)) { err(p, 'debe ser un objeto'); return; } unknown(r, KNOWN.rarity, p);
      if (checkId(r.id, p + '.id', 'rareza')) { if (rIds[r.id]) err(p + '.id', 'rareza duplicada: ' + r.id); rIds[r.id] = true; }
      if (r.color != null && !COLOR_RE.test(r.color)) err(p + '.color', 'color debe ser #rrggbb');
    });
    var hasRarities = Object.keys(rIds).length > 0, gIds = {};
    if (raw.generations != null && !Array.isArray(raw.generations)) err('generations', 'debe ser una lista');
    (Array.isArray(raw.generations) ? raw.generations : []).forEach(function (g, n) {
      var p = 'generations[' + n + ']'; if (!isObj(g)) { err(p, 'debe ser un objeto'); return; } unknown(g, KNOWN.generation, p);
      if (checkId(g.id, p + '.id', 'generación')) { if (gIds[g.id]) err(p + '.id', 'generación duplicada: ' + g.id); gIds[g.id] = true; }
      if (!str(g.label, 40)) warn(p + '.label', 'sin etiqueta: se mostrará el id');
      if (g.note != null && (typeof g.note !== 'string' || g.note.length > 200)) err(p + '.note', 'texto (máx. 200)');
      if (g.current != null && typeof g.current !== 'boolean') err(p + '.current', 'true o false');
    });
    if (raw.schema !== 3 && ((raw.generations || []).length || JSON.stringify(raw.seasons || []).indexOf('"calendar"') >= 0 || JSON.stringify(raw.seasons || []).indexOf('"generation"') >= 0)) warn('schema', 'hay generaciones o calendario: usa schema 3');
    if (!Array.isArray(raw.seasons)) { err('seasons', 'falta la lista «seasons»'); return { errors: errors, warnings: warnings, stats: stats }; }
    var sIds = {};
    var checkInfo = function (o, p) {
      if (o.rarity != null) { if (typeof o.rarity !== 'string' || !str(o.rarity, 40)) err(p + '.rarity', 'texto no vacío (máx. 40)'); else if (hasRarities && !rIds[o.rarity]) warn(p + '.rarity', 'rareza no declarada en «rarities»: se muestra tal cual'); }
      if (o.ability != null) { if (typeof o.ability === 'string') { if (o.ability.length > 500) err(p + '.ability', 'máx. 500 caracteres'); } else if (isObj(o.ability)) { if (String(o.ability.name || '').length > 60) err(p + '.ability.name', 'máx. 60'); if (String(o.ability.text || '').length > 500) err(p + '.ability.text', 'máx. 500'); } else err(p + '.ability', 'texto u objeto {name, text}'); }
      if (o.obtain != null && (typeof o.obtain !== 'string' || o.obtain.length > 500)) err(p + '.obtain', 'texto (máx. 500)');
      if (o.location != null && (typeof o.location !== 'string' || o.location.length > 200)) err(p + '.location', 'texto (máx. 200)');
      if (o.added != null && !validDate(o.added)) err(p + '.added', 'fecha no válida (YYYY-MM-DD)');
      if (o.availability != null && !AVAIL[o.availability]) err(p + '.availability', 'valor no válido; permitidos: ' + E.AVAILABILITY.map(function (a) { return a.id; }).join(', '));
      if (o.availabilityNote != null && (typeof o.availabilityNote !== 'string' || o.availabilityNote.length > 200)) err(p + '.availabilityNote', 'texto (máx. 200)');
      if (o.source != null && (typeof o.source !== 'string' || !srcIds[o.source])) err(p + '.source', 'fuente no declarada en «sources»: ' + String(o.source));
      if (o.generation != null) { if (typeof o.generation !== 'string' || !ID_RE.test(o.generation)) err(p + '.generation', 'id de generación no válido'); else if (!gIds[o.generation]) err(p + '.generation', 'generación no declarada en «generations»: ' + o.generation); }
    };
    raw.seasons.forEach(function (s, sn) {
      var sp0 = 'seasons[' + sn + ']'; if (!isObj(s)) { err(sp0, 'debe ser un objeto'); return; } unknown(s, KNOWN.season, sp0);
      if (checkId(s.id, sp0 + '.id', 'temporada')) {
        if (sIds[s.id]) err(sp0 + '.id', 'temporada duplicada: ' + s.id); sIds[s.id] = true;
        if (opts.onlySeasons && opts.onlySeasons.indexOf(s.id) < 0) err(sp0 + '.id', 'solo se admite ' + opts.onlySeasons.join(', ') + ' (restricción actual)');
      }
      if (!str(s.label, 40)) warn(sp0 + '.label', 'sin etiqueta: se mostrará el id');
      if (s.status != null && s.status !== 'available' && s.status !== 'coming_soon') err(sp0 + '.status', 'available o coming_soon');
      stats.seasons++; var spIds = {}, itIds = {}, svKeys = {}, names = {}, nItems = 0, anyImage = false;
      if (s.spirits != null && !Array.isArray(s.spirits)) { err(sp0 + '.spirits', 'debe ser una lista'); return; }
      (s.spirits || []).forEach(function (sp, n) {
        var p = sp0 + '.spirits[' + n + ']'; if (!isObj(sp)) { err(p, 'debe ser un objeto'); return; } unknown(sp, KNOWN.spirit, p); stats.spirits++;
        if (checkId(sp.id, p + '.id', 'espíritu')) { if (spIds[sp.id]) err(p + '.id', 'espíritu duplicado en la temporada: ' + sp.id); spIds[sp.id] = true; }
        if (!str(sp.name, 60)) err(p + '.name', 'el espíritu necesita nombre'); else { var nk = E.normText(sp.name); if (names[nk]) err(p + '.name', 'mismo nombre que otro espíritu («' + sp.name + '»): un espíritu que regresa conserva su id original (así conserva su progreso); no se añade como uno nuevo'); names[nk] = true; }
        checkInfo(sp, p);
        if (!Array.isArray(sp.variants) || !sp.variants.length) { warn(p + '.variants', 'sin combinación espíritu–variante confirmada: se muestra como pendiente y su progreso no se puede guardar'); return; }
        sp.variants.forEach(function (v, k) {
          var q = p + '.variants[' + k + ']'; if (!isObj(v)) { err(q, 'debe ser un objeto'); return; } unknown(v, KNOWN.item, q); nItems++; stats.items++;
          if (typeof v.variant !== 'string' || !vIds[v.variant]) err(q + '.variant', 'variante no declarada en «variants»: ' + String(v.variant)); else {
            var key = sp.id + '|' + v.variant; if (svKeys[key]) err(q + '.variant', 'variante repetida en este espíritu: ' + v.variant); svKeys[key] = true; }
          var iid = v.id != null ? v.id : null; if (iid != null) { if (checkId(iid, q + '.id', 'tarjeta')) { if (itIds[iid]) err(q + '.id', 'id de tarjeta duplicado: ' + iid); itIds[iid] = true; } }
          if (v.image == null || v.image === '') { stats.imagesMissing++; warn(q + '.image', 'imagen faltante'); }
          else if (typeof v.image !== 'string' || !IMG_RE.test(v.image) || v.image.indexOf('..') >= 0) err(q + '.image', 'ruta no válida (relativa a mundo-03/, .webp/.png/.jpg/.avif, sin «..»)');
          else {
            anyImage = true;
            if (v.image.indexOf('assets/espiritus/') !== 0) warn(q + '.image', 'se recomienda guardarla en assets/espiritus/');
            if (typeof opts.imageExists === 'function') { var ex = opts.imageExists(v.image); if (ex === false) { stats.imagesMissing++; warn(q + '.image', 'el archivo no existe: ' + v.image); } else if (ex === true) stats.imagesFound++; }
          }
          if (v.name != null && (typeof v.name !== 'string' || v.name.length > 80)) err(q + '.name', 'texto (máx. 80)');
          checkInfo(v, q);
        });
      });
      if (s.calendar != null && !Array.isArray(s.calendar)) err(sp0 + '.calendar', 'debe ser una lista');
      var calIds = {};
      (Array.isArray(s.calendar) ? s.calendar : []).forEach(function (c, n) {
        var q = sp0 + '.calendar[' + n + ']'; if (!isObj(c)) { err(q, 'debe ser un objeto'); return; } unknown(c, KNOWN.calendar, q);
        if (checkId(c.id, q + '.id', 'entrada de calendario')) { if (calIds[c.id]) err(q + '.id', 'id de calendario duplicado: ' + c.id); calIds[c.id] = true; }
        if (!CAL[c.type]) err(q + '.type', 'tipo no válido; permitidos: ' + E.CALENDAR_TYPES.map(function (t) { return t.id; }).join(', '));
        if (!validDate(c.date)) err(q + '.date', 'fecha obligatoria y válida (YYYY-MM-DD): no se publican entradas sin fecha confirmada');
        if (typeof c.spirit !== 'string' || !spIds[c.spirit]) err(q + '.spirit', 'espíritu no existe en esta temporada: ' + String(c.spirit));
        else if (c.variant != null && !svKeys[c.spirit + '|' + c.variant]) err(q + '.variant', 'ese espíritu no tiene la variante ' + String(c.variant));
        if (c.note != null && (typeof c.note !== 'string' || c.note.length > 200)) err(q + '.note', 'texto (máx. 200)');
        if (c.source == null || c.source === '') warn(q + '.source', 'sin enlace de fuente oficial: no se podrá verificar la fecha');
        else if (typeof c.source !== 'string' || !HTTPS_RE.test(c.source.trim())) err(q + '.source', 'debe ser un enlace https');
      });
      if (nItems > E.CATALOG_LIMITS.itemsPerSeason) err(sp0, 'demasiadas tarjetas (' + nItems + '): el servidor admite ' + E.CATALOG_LIMITS.itemsPerSeason + ' filas por usuario');
      if (s.status === 'available' && !nItems) warn(sp0 + '.status', 'available sin espíritus: la página lo mostrará como «Próximamente»');
      if (s.status === 'coming_soon' && nItems) warn(sp0 + '.status', 'tiene espíritus pero sigue en coming_soon: no se mostrarán hasta pasarlo a available');
      if (s.imageCredit != null) { if (!isObj(s.imageCredit)) err(sp0 + '.imageCredit', 'debe ser un objeto'); else unknown(s.imageCredit, KNOWN.credit, sp0 + '.imageCredit'); }
      if (anyImage && !(isObj(s.imageCredit) && str(s.imageCredit.owner, 80) && str(s.imageCredit.permission, 400))) warn(sp0 + '.imageCredit', 'hay imágenes sin crédito/permiso verificado (owner y permission): NO publicar hasta documentarlo');
    });
    return { errors: errors, warnings: warnings, stats: stats };
  };

  /** Forma canónica para exportar: orden de campos fijo, sin vacíos, sin campos desconocidos (salida estable y revisable en git). */
  E.canonicalCatalog = function (raw) {
    var pick = function (o, keys) { var r = {}; keys.forEach(function (k) { var v = o[k]; if (v === undefined || v === null || v === '') return; if (Array.isArray(v) && !v.length && k !== 'spirits' && k !== 'variants') return; r[k] = v; }); return r; };
    var info = function (o) { var r = {}; ['rarity', 'ability', 'obtain', 'personalities', 'stamps', 'location', 'added', 'availability', 'availabilityNote', 'generation', 'source'].forEach(function (k) { var v = o[k]; if (v === undefined || v === null || v === '') return; if (k === 'ability' && typeof v === 'object' && !v.name && !v.text) return; r[k] = v; }); return r; };
    var out = { schema: 3 };
    if (raw.updated) out.updated = raw.updated;
    if (raw._comentario) out._comentario = raw._comentario;
    if (raw.legal && raw.legal.disclaimer) out.legal = { disclaimer: raw.legal.disclaimer };
    out.variants = (raw.variants || []).map(function (v) { return pick(v, KNOWN.variant); });
    if ((raw.rarities || []).length) out.rarities = raw.rarities.map(function (r) { return pick(r, KNOWN.rarity); });
    if ((raw.sources || []).length) out.sources = raw.sources.map(function (x) { return pick(x, KNOWN.source); });
    if ((raw.generations || []).length) out.generations = raw.generations.map(function (g) { return pick(g, KNOWN.generation); });
    if ((raw.stamps || []).length) out.stamps = raw.stamps.map(function (x) { return pick(x, ['id', 'label', 'description']); });
    out.seasons = (raw.seasons || []).map(function (s) {
      var r = pick(s, ['id', 'label', 'status', 'message']);
      if (s.imageCredit && typeof s.imageCredit === 'object') { var c = pick(s.imageCredit, KNOWN.credit); if (Object.keys(c).length) r.imageCredit = c; }
      if ((s.calendar || []).length) r.calendar = s.calendar.map(function (c) { return pick(c, KNOWN.calendar); });
      r.spirits = (s.spirits || []).map(function (sp) {
        var q = { id: sp.id, name: sp.name }; Object.assign(q, info(sp));
        q.variants = (sp.variants || []).map(function (v) { var w = pick(v, ['variant', 'id', 'name', 'image']); return Object.assign(w, info(v)); });
        return q;
      });
      return r;
    });
    return out;
  };

  root.GeoArmyEspiritus = E;
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : this);

;/* js/espiritus-ficha.js */
/* Mundo 03 — Fortnite · Ficha individual de un espíritu (diálogo accesible). Apto para producción.
   TODOS los datos salen del catálogo JSON ya normalizado (E.itemFacts): lo que el catálogo no trae NO se muestra ni se inventa.
   «Conseguido» y «Dominado» actúan sobre el mismo borrador que las tarjetas (se guardan con «Guardar progreso»).
   Todo texto se inserta con textContent (DOM seguro). */
(function () {
  'use strict';
  var UI = window.GeoArmyUI, E = window.GeoArmyEspiritus;
  if (!UI || !E) return;
  var el = UI.el, icon = UI.icon;
  var st = { id: null, opener: null, root: null, onKey: null };

  function api() { return window.GeoArmyEspiritusUI; }
  function season() { var A = api(), S = A && A.state; return S && S.catalog ? S.catalog.seasons.filter(function (s) { return s.id === S.seasonId; })[0] : null; }
  function itemById(id) { var s = season(); return s ? s.items.filter(function (i) { return i.id === id; })[0] : null; }

  function noImage() { return el('span', { class: 'm3f-es-noimg', role: 'img', 'aria-label': 'Imagen pendiente' }, icon('ghost'), el('span', { text: 'Imagen pendiente' })); }
  function bigArt(item) {
    if (!item.image) return noImage();
    var img = el('img', { src: E.assetUrl(item.image), alt: item.name, width: '183', height: '164', decoding: 'async' });
    img.addEventListener('error', function () { if (img.parentNode) img.parentNode.replaceChild(noImage(), img); });
    return img;
  }
  function factRow(f) {
    var dd = el('dd', {});
    if (f.key === 'ability') { if (f.name) dd.appendChild(el('strong', { class: 'm3f-fx-abname', text: f.name })); if (f.value) dd.appendChild(el('span', { text: f.value })); }
    else if (f.key === 'rarity') dd.appendChild(el('span', { class: 'm3f-fx-rar', style: f.color ? '--rc:' + f.color : null, text: f.value }));
    else if (f.key === 'availability') { dd.appendChild(el('span', { class: 'm3f-fx-av m3f-fx-av--' + f.tone, text: f.value })); if (f.note) dd.appendChild(el('span', { class: 'm3f-fx-note', text: f.note })); }
    else dd.appendChild(document.createTextNode(f.value));
    return el('div', { class: 'm3f-fx-row' }, el('dt', { text: f.label }), dd);
  }
  function check(item, kind, on, can) {
    var id = 'fx-' + kind + '-' + item.id, label = kind === 'owned' ? 'Conseguido' : 'Dominado';
    var input = el('input', { type: 'checkbox', id: id, checked: on ? true : false, disabled: can ? false : true, 'aria-label': label + ': ' + item.name });
    input.addEventListener('change', function () { api().toggle(item.id, kind, input.checked); render(); var n = document.getElementById(id); if (n) n.focus(); });
    return el('label', { class: 'm3f-es-check m3f-es-check--' + kind, for: id }, input, el('span', { class: 'm3f-es-box', 'aria-hidden': 'true' }, icon('check')), el('span', { text: label }));
  }
  function wishBtn(item, o) {
    var A = api(), on = A.isWished(item.id);
    var b = el('button', { type: 'button', id: 'fx-wish-' + item.id, class: 'm3f-btn m3f-btn-ghost m3f-es-wish m3f-fx-wish' + (on ? ' is-on' : ''), 'aria-pressed': on ? 'true' : 'false',
      disabled: !A.canEdit() || o ? true : false,
      title: o ? 'Ya lo tienes: no hace falta desearlo' : (on ? 'Quitar de mi lista de deseos' : 'Añadir a mi lista de deseos') }, icon('star'),
      el('span', { text: on ? 'En mi lista de deseos' : 'Añadir a deseos' }));
    b.addEventListener('click', function () { A.toggleWish(item.id, !on); render(); var n = document.getElementById('fx-wish-' + item.id); if (n) n.focus(); });
    return b;
  }
  function calendarBlock(item, s) {
    var list = E.itemCalendar(s, item); if (!list.length) return null;
    return el('div', { class: 'm3f-fx-cal' }, el('h3', { class: 'm3f-hs-sub', text: 'Calendario' }),
      el('ul', { class: 'm3f-fx-callist' }, list.map(function (c) {
        return el('li', {}, el('span', { class: 'm3f-cal-type m3f-cal-type--' + c.type, text: c.typeLabel }), el('time', { datetime: c.date, text: E.formatDate(c.date) }),
          c.note ? el('span', { class: 'm3f-dim', text: c.note }) : null,
          c.source ? el('a', { href: c.source, target: '_blank', rel: 'noopener noreferrer', class: 'm3f-cal-src', text: 'Fuente' }) : null);
      })));
  }
  function neighbours(item) {
    var list = api().visibleItems(), n = list.map(function (i) { return i.id; }), k = n.indexOf(item.id);
    return { prev: k > 0 ? list[k - 1] : null, next: k >= 0 && k < list.length - 1 ? list[k + 1] : null, pos: k >= 0 ? (k + 1) + ' de ' + list.length : '' };
  }

  function render() {
    var A = api(), item = itemById(st.id), s = season();
    if (!st.root) return;
    if (!item || !s) { close(); return; }
    var o = A.isOwned(item.id), m = A.isMastered(item.id), can = A.canEdit(), facts = E.itemFacts(item), nb = neighbours(item);
    var vcolor = (A.state.catalog.variants.filter(function (v) { return v.id === item.variant; })[0] || {}).color;
    var panel = st.root.querySelector('.m3f-fx-panel'); panel.textContent = '';
    if (vcolor) panel.style.setProperty('--vc', vcolor);
    panel.classList.toggle('is-owned', o); panel.classList.toggle('is-mastered', m);
    var dl = el('dl', { class: 'm3f-fx-facts' }, facts.map(factRow));
    panel.appendChild(el('button', { type: 'button', class: 'm3f-fx-close', 'aria-label': 'Cerrar ficha', onclick: close }, icon('x')));
    panel.appendChild(el('div', { class: 'm3f-fx-art' }, bigArt(item), m ? el('span', { class: 'm3f-es-star' }, icon('star'), el('span', { text: 'Dominado' })) : null));
    panel.appendChild(el('div', { class: 'm3f-fx-info' },
      el('p', { class: 'm3f-fx-kicker', text: s.label + ' · ' + item.spiritName }),
      el('h2', { class: 'm3f-fx-title', id: 'm3fFxTitle', text: item.name }),
      dl,
      facts.length <= 1 ? el('p', { class: 'm3f-dim m3f-fx-empty', text: 'El catálogo aún no trae más datos de este espíritu.' }) : null,
      calendarBlock(item, s),
      el('div', { class: 'm3f-es-checks m3f-fx-checks' }, check(item, 'owned', o, can), check(item, 'mastered', m, can), A.wishlistEnabled() ? wishBtn(item, o) : null),
      can ? null : el('p', { class: 'm3f-dim m3f-fx-hint', text: A.editHint() }),
      el('div', { class: 'm3f-fx-nav' },
        el('button', { type: 'button', class: 'm3f-btn m3f-btn-ghost', disabled: nb.prev ? false : true, onclick: function () { go(nb.prev); } }, icon('up'), el('span', { text: 'Anterior' })),
        el('span', { class: 'm3f-dim', text: nb.pos }),
        el('button', { type: 'button', class: 'm3f-btn m3f-btn-ghost', disabled: nb.next ? false : true, onclick: function () { go(nb.next); } }, el('span', { text: 'Siguiente' }), icon('down')))));
    panel.setAttribute('aria-labelledby', 'm3fFxTitle');
  }
  function go(item) { if (!item) return; st.id = item.id; render(); var t = st.root.querySelector('.m3f-fx-close'); if (t) t.focus(); UI.announce('Ficha de ' + item.name); }

  function focusables() { return Array.prototype.slice.call(st.root.querySelectorAll('button:not([disabled]),input:not([disabled]),[href],[tabindex]:not([tabindex="-1"])')); }
  function open(id, opener) {
    if (st.root) close(true);
    st.id = id; st.opener = opener || document.activeElement;
    var root = el('div', { class: 'm3f-fx', id: 'm3fEsFicha' },
      el('div', { class: 'm3f-fx-back', onclick: function () { close(); } }),
      el('div', { class: 'm3f-fx-panel', role: 'dialog', 'aria-modal': 'true' }));
    document.body.appendChild(root); st.root = root; document.documentElement.classList.add('m3f-fx-lock');
    render();
    st.onKey = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = focusables(); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!root.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', st.onKey);
    var c = root.querySelector('.m3f-fx-close'); if (c) c.focus();
    var it = itemById(id); if (it) UI.announce('Ficha de ' + it.name + ' abierta');
  }
  function close(silent) {
    if (!st.root) return;
    document.removeEventListener('keydown', st.onKey); st.root.remove(); st.root = null; document.documentElement.classList.remove('m3f-fx-lock');
    var op = st.opener, last = st.id; st.opener = null; st.id = null;
    if (silent) return;
    if (!(op && op.isConnected)) op = document.querySelector('.m3f-es-open[data-open="' + String(last).replace(/"/g, '') + '"]') || document.getElementById('m3fEsGrid');
    if (op) { try { op.focus(); } catch (e) { /* nada */ } }
  }
  /** La rejilla se repinta al marcar/filtrar: se refresca la ficha abierta (y se cierra si el elemento ya no existe). */
  function refresh() { if (st.root) render(); }

  window.GeoArmyEspiritusFicha = { open: open, close: close, refresh: refresh, isOpen: function () { return !!st.root; } };
})();

;/* js/espiritus-share.js */
/* Mundo 03 — Fortnite · «Compartir colección» de Espíritus. Apto para producción.
   Genera una imagen PNG (canvas, en el navegador: no se sube nada a ningún servidor) con el logo de GEO ARMY, la temporada, las imágenes,
   los nombres y el porcentaje de progreso. Reglas:
   · Usa ÚNICAMENTE el progreso GUARDADO (nunca el borrador con cambios sin guardar).
   · No incluye identificadores privados: ni id de cuenta, ni nombre de usuario, ni correo, ni dispositivo. Solo datos del catálogo y los conteos.
   · Cuatro listas: colección completa · los que faltan por conseguir · los que ya tengo pero falta dominar · mi LISTA DE DESEOS (solo si el guardado de deseos está activo).
   Todo texto de la interfaz se inserta con textContent (DOM seguro). */
(function () {
  'use strict';
  var UI = window.GeoArmyUI, E = window.GeoArmyEspiritus;
  if (!UI || !E) return;
  var el = UI.el, icon = UI.icon;
  var W = 1200, PAD = 48, MAX_ITEMS = 300, MAX_H = 9000, LOGO = (window.GAF_SHARE_LOGO || '../logo.png');
  var st = { root: null, opener: null, mode: 'all', onKey: null, token: 0, blob: null, canvas: null };

  function api() { return window.GeoArmyEspiritusUI; }
  function snap() { var A = api(); return A ? A.savedSnapshot() : null; }

  /* ---------- dibujo (sin DOM de la página; recibe todo lo que necesita) ---------- */
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function lines(ctx, text, maxW, maxLines) {
    var words = String(text).split(/\s+/), out = [], cur = '';
    words.forEach(function (w) {
      var t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { out.push(cur); cur = w; }
    });
    if (cur) out.push(cur);
    if (out.length > maxLines) { out = out.slice(0, maxLines); var l = out[maxLines - 1]; while (l.length > 1 && ctx.measureText(l + '…').width > maxW) l = l.slice(0, -1); out[maxLines - 1] = l + '…'; }
    return out.map(function (l) { return ctx.measureText(l).width > maxW ? l.slice(0, Math.max(1, Math.floor(l.length * maxW / ctx.measureText(l).width) - 1)) + '…' : l; });
  }
  function gridCols(n) { return n <= 3 ? Math.max(1, n) : n <= 8 ? 4 : n <= 18 ? 5 : n <= 40 ? 6 : n <= 84 ? 8 : 10; }

  /** Dibuja la imagen. d = { season, mode, items, summary, imgs:{itemId→Image|null}, logo:Image|null, saved, disclaimer } → canvas */
  function draw(d) {
    var items = d.items.slice(0, MAX_ITEMS), extra = d.items.length - items.length, n = items.length;
    var cols = gridCols(Math.max(n, 1)), gap = n > 40 ? 12 : 18, cw = Math.min(280, Math.floor((W - 2 * PAD - (cols - 1) * gap) / cols)), small = cw < 150;
    var artH = Math.round(cw * 164 / 183), nameH = small ? 34 : 50, ch = artH + nameH + 12, rows = Math.max(1, Math.ceil(n / cols));
    var gridW = cols * cw + (cols - 1) * gap, gx = Math.round((W - gridW) / 2);
    var headH = 250, footH = 134, emptyH = n ? 0 : 140;
    var H = Math.min(MAX_H, headH + rows * (ch + gap) + (extra > 0 ? 40 : 0) + emptyH + footH);
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d');
    // fondo
    var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0a1230'); g.addColorStop(1, '#04070f'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    var glow = c.createRadialGradient(W * .85, 0, 10, W * .85, 0, 700); glow.addColorStop(0, 'rgba(23,224,196,.20)'); glow.addColorStop(1, 'rgba(23,224,196,0)'); c.fillStyle = glow; c.fillRect(0, 0, W, 700);
    // cabecera: logo + títulos
    if (d.logo) { c.save(); rr(c, PAD, 44, 96, 96, 20); c.clip(); c.drawImage(d.logo, PAD, 44, 96, 96); c.restore(); }
    c.textBaseline = 'alphabetic'; c.fillStyle = '#17e0c4'; c.font = '700 22px Orbitron, Inter, sans-serif'; c.fillText('GEO ARMY', PAD + 120, 76);
    c.fillStyle = '#fff'; c.font = '800 44px Inter, system-ui, sans-serif'; c.fillText(d.mode === 'wished' ? 'Lista de deseos de Espíritus' : 'Colección de Espíritus', PAD + 120, 124);
    c.fillStyle = '#a8f5ea'; c.font = '600 24px Inter, system-ui, sans-serif'; c.fillText(d.season.label + ' · ' + d.modeLabel, PAD + 120, 160);
    // progreso
    var s = d.summary, bx = PAD, by = 188, bw = W - 2 * PAD;
    var wishMode = d.mode === 'wished';
    c.fillStyle = '#fff'; c.font = '800 30px Inter, system-ui, sans-serif';
    c.fillText(wishMode ? s.wished + (s.wished === 1 ? ' espíritu que quiero conseguir' : ' espíritus que quiero conseguir') : s.owned + ' / ' + s.total + ' conseguidos · ' + s.ownedPct, bx, by + 30);
    c.fillStyle = wishMode ? '#a8f5ea' : '#ffc83d'; c.font = '700 22px Inter, system-ui, sans-serif';
    var t2 = wishMode ? 'Colección: ' + s.owned + ' / ' + s.total + ' · ' + s.ownedPct : s.mastered + ' / ' + s.total + ' dominados · ' + s.masteredPct; c.textAlign = 'right'; c.fillText(t2, W - PAD, by + 30); c.textAlign = 'left';
    rr(c, bx, by + 42, bw, 12, 6); c.fillStyle = 'rgba(147,166,198,.25)'; c.fill();
    if (s.total && s.owned) { var f = c.createLinearGradient(bx, 0, bx + bw, 0); f.addColorStop(0, '#12c8ae'); f.addColorStop(1, '#5cf2dd'); rr(c, bx, by + 42, Math.max(12, bw * s.owned / s.total), 12, 6); c.fillStyle = f; c.fill(); }
    // cuadrícula
    var y0 = headH;
    if (!n) { c.fillStyle = '#93a6c6'; c.font = '600 26px Inter, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(d.mode === 'wished' ? 'Tu lista de deseos está vacía.' : 'No hay espíritus en esta lista.', W / 2, y0 + 70); c.textAlign = 'left'; }
    items.forEach(function (it, k) {
      var col = k % cols, row = Math.floor(k / cols), x = gx + col * (cw + gap), y = y0 + row * (ch + gap);
      if (y + ch > H - footH + 10) return;
      var o = E.isOwned(d.saved, d.season.id, it.id), m = E.isMastered(d.saved, d.season.id, it.id);
      var dim = d.mode === 'all' && !o;
      rr(c, x, y, cw, ch, 16); c.fillStyle = 'rgba(14,22,46,.92)'; c.fill(); c.lineWidth = 2; c.strokeStyle = m ? 'rgba(255,200,61,.9)' : o ? 'rgba(23,224,196,.75)' : 'rgba(130,190,255,.18)'; c.stroke();
      c.save(); rr(c, x + 1, y + 1, cw - 2, artH, 15); c.clip();
      var im = d.imgs[it.id];
      if (im) { c.globalAlpha = dim ? .38 : 1; c.drawImage(im, x + 1, y + 1, cw - 2, artH); c.globalAlpha = 1; }
      else { c.fillStyle = '#0b1226'; c.fillRect(x, y, cw, artH); c.fillStyle = '#4b5d82'; c.font = '700 ' + Math.round(cw * .28) + 'px Inter, sans-serif'; c.textAlign = 'center'; c.fillText('?', x + cw / 2, y + artH * .62); c.textAlign = 'left'; }
      c.restore();
      if (!small && it.variantLabel) { c.font = '700 13px Inter, sans-serif'; var tw = c.measureText(it.variantLabel.toUpperCase()).width + 18; rr(c, x + 8, y + 8, tw, 24, 12); c.fillStyle = 'rgba(2,6,16,.78)'; c.fill(); c.fillStyle = '#fff'; c.fillText(it.variantLabel.toUpperCase(), x + 17, y + 25); }
      if (!small && (it.availability === 'upcoming' || it.availability === 'retired')) {     // solo los indicadores oficiales que importan al compartir
        var al = E.availabilityLabel(it.availability); c.font = '700 13px Inter, sans-serif'; var aw = c.measureText(al).width + 18;
        rr(c, x + 8, y + artH - 30, aw, 24, 12); c.fillStyle = it.availability === 'upcoming' ? 'rgba(23,224,196,.92)' : 'rgba(255,200,61,.92)'; c.fill(); c.fillStyle = '#04100e'; c.fillText(al, x + 17, y + artH - 13);
      }
      if (d.mode === 'wished' && E.isWished(d.saved, d.season.id, it.id)) {
        var ws = small ? 22 : 30, wx = x + cw - ws - 8, wy = y + 8; c.beginPath(); c.arc(wx + ws / 2, wy + ws / 2, ws / 2, 0, 6.2832); c.fillStyle = '#ff7ac8'; c.fill();
        c.strokeStyle = '#2a0a1d'; c.lineWidth = small ? 2 : 2.6; c.lineJoin = 'round'; c.beginPath();
        var sx = wx + ws / 2, sy = wy + ws / 2, SR = ws * .3, sr = SR * .45; for (var q = 0; q < 10; q++) { var rd = q % 2 ? sr : SR, an = -Math.PI / 2 + q * Math.PI / 5; c[q ? 'lineTo' : 'moveTo'](sx + Math.cos(an) * rd, sy + Math.sin(an) * rd); } c.closePath(); c.stroke();
      } else
      if (m || o) { var bs = small ? 22 : 30, bxx = x + cw - bs - 8, byy = y + 8; c.beginPath(); c.arc(bxx + bs / 2, byy + bs / 2, bs / 2, 0, 6.2832); c.fillStyle = m ? '#ffc83d' : '#17e0c4'; c.fill();
        c.strokeStyle = '#04100e'; c.lineWidth = small ? 2.4 : 3.2; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
        if (m) { var cx = bxx + bs / 2, cy = byy + bs / 2, R = bs * .3, r2 = R * .45; for (var i = 0; i < 10; i++) { var rad = i % 2 ? r2 : R, a = -Math.PI / 2 + i * Math.PI / 5; c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); } c.closePath(); c.fillStyle = '#04100e'; c.fill(); }
        else { c.moveTo(bxx + bs * .28, byy + bs * .52); c.lineTo(bxx + bs * .45, byy + bs * .68); c.lineTo(bxx + bs * .74, byy + bs * .34); c.stroke(); } }
      c.fillStyle = dim ? '#93a6c6' : '#fff'; c.font = '800 ' + (small ? 14 : 18) + 'px Inter, system-ui, sans-serif';
      lines(c, it.name, cw - 20, small ? 2 : 2).forEach(function (l, li) { c.fillText(l, x + 10, y + artH + (small ? 17 : 24) + li * (small ? 15 : 21)); });
    });
    if (extra > 0) { c.fillStyle = '#93a6c6'; c.font = '600 22px Inter, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('… y ' + extra + ' más', W / 2, y0 + rows * (ch + gap) + 22); c.textAlign = 'left'; }
    // pie
    c.fillStyle = '#93a6c6'; c.font = '500 14px Inter, system-ui, sans-serif';
    lines(c, d.disclaimer || 'Fortnite y los espíritus son marcas y obras de Epic Games, Inc. Material no oficial.', W - 2 * PAD - 200, 3).forEach(function (l, i) { c.fillText(l, PAD, H - footH + 34 + i * 18); });
    c.font = '500 13px Inter, system-ui, sans-serif';
    lines(c, E.EPIC_NOTICE_EN, W - 2 * PAD - 200, 2).forEach(function (l, i) { c.fillText(l, PAD, H - footH + 34 + 3 * 18 + 6 + i * 17); });
    c.fillStyle = '#17e0c4'; c.font = '700 20px Orbitron, Inter, sans-serif'; c.textAlign = 'right'; c.fillText('geoarmy.tv', W - PAD, H - footH + 48); c.textAlign = 'left';
    return cv;
  }

  function loadImg(src) { return new Promise(function (res) { if (!src) return res(null); var i = new Image(); if (/^https:\/\//.test(src)) i.crossOrigin = 'anonymous'; i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; }); }
  function fontsReady() { return document.fonts && document.fonts.load ? Promise.all([document.fonts.load('800 20px Inter'), document.fonts.load('700 20px Orbitron')]).catch(function () {}) : Promise.resolve(); }

  /* ---------- panel ---------- */
  function modeInfo(id) { return E.SHARE_MODES.filter(function (m) { return m.id === id; })[0]; }
  function caption(season, mode, sum, n) {
    if (mode === 'wished') return 'Mi lista de deseos de Espíritus de ' + season.label + ' en GEO ARMY: ' + n + (n === 1 ? ' espíritu' : ' espíritus') + ' por conseguir.';
    if (mode === 'missing') return 'Me faltan ' + n + ' espíritus de ' + season.label + ' en GEO ARMY. Llevo ' + sum.owned + '/' + sum.total + ' (' + sum.ownedPct + ').';
    if (mode === 'unmastered') return 'Me faltan por dominar ' + n + ' espíritus de ' + season.label + ' en GEO ARMY. Dominados: ' + sum.mastered + '/' + sum.total + ' (' + sum.masteredPct + ').';
    return 'Mi colección de Espíritus de ' + season.label + ' en GEO ARMY: ' + sum.owned + '/' + sum.total + ' (' + sum.ownedPct + '), ' + sum.mastered + ' dominados.';
  }
  function fileName(season, mode) { return 'geoarmy-espiritus-' + String(season.id).replace(/[^A-Za-z0-9_-]/g, '') + '-' + mode + '.png'; }

  function generate() {
    var sn = snap(); if (!sn || !sn.ready || !st.root) return;
    var season = sn.catalog.seasons.filter(function (s) { return s.id === sn.seasonId; })[0], my = ++st.token;
    var body = st.root.querySelector('.m3f-sh-preview'), status = st.root.querySelector('.m3f-sh-status'), mode = st.mode;
    var items = E.shareList(season, sn.saved, mode), sum = E.shareSummary(season, sn.saved);
    status.textContent = 'Generando imagen…'; setActions(false);
    Promise.all([fontsReady(), loadImg(LOGO), Promise.all(items.slice(0, MAX_ITEMS).map(function (i) { return loadImg(E.assetUrl(i.image)).then(function (im) { return [i.id, im]; }); }))]).then(function (r) {
      if (my !== st.token || !st.root) return;
      var imgs = {}; r[2].forEach(function (p) { imgs[p[0]] = p[1]; });
      var cv = draw({ season: season, mode: mode, modeLabel: modeInfo(mode).label, items: items, summary: sum, imgs: imgs, logo: r[1], saved: sn.saved, disclaimer: sn.catalog.disclaimer });
      cv.className = 'm3f-sh-canvas'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Vista previa de la imagen: ' + modeInfo(mode).label + ', ' + season.label + ', ' + sum.owned + ' de ' + sum.total + ' conseguidos');
      body.textContent = ''; body.appendChild(cv); st.canvas = cv; st.blob = null;
      cv.toBlob(function (b) {
        if (my !== st.token) return; st.blob = b; st.caption = caption(season, mode, sum, items.length); st.file = fileName(season, mode);
        status.textContent = items.length ? items.length + (items.length === 1 ? ' espíritu en la imagen.' : ' espíritus en la imagen.') : 'No hay espíritus en esta lista: no hay nada que compartir.';
        setActions(!!b && items.length > 0);
      }, 'image/png');
    });
  }
  function setActions(on) { if (!st.root) return; Array.prototype.forEach.call(st.root.querySelectorAll('[data-needs-img]'), function (b) { b.disabled = !on; if (b.tagName === 'A') b.setAttribute('aria-disabled', on ? 'false' : 'true'); }); }
  function flash(msg) { var s = st.root && st.root.querySelector('.m3f-sh-status'); if (s) s.textContent = msg; UI.announce(msg); }

  function download() {
    if (!st.blob) return; var url = URL.createObjectURL(st.blob), a = el('a', { href: url, download: st.file }); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000); flash('Imagen descargada.');
  }
  function nativeShare() {
    if (!st.blob) return; var f = new File([st.blob], st.file, { type: 'image/png' });
    navigator.share({ files: [f], title: 'Mi colección de Espíritus · GEO ARMY', text: st.caption }).then(function () { flash('Compartido.'); }, function (e) { if (e && e.name !== 'AbortError') flash('No se pudo abrir el menú de compartir: descarga la imagen.'); });
  }
  function copyImage() {
    if (!st.blob) return;
    navigator.clipboard.write([new ClipboardItem({ 'image/png': st.blob })]).then(function () { flash('Imagen copiada: pégala en tu red social.'); }, function () { flash('No se pudo copiar: descarga la imagen.'); });
  }
  function copyText() { navigator.clipboard.writeText(st.caption || '').then(function () { flash('Texto copiado.'); }, function () { flash('No se pudo copiar el texto.'); }); }
  function canNative() { try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' })] })); } catch (e) { return false; } }
  function canCopyImg() { return !!(navigator.clipboard && navigator.clipboard.write && window.ClipboardItem); }

  function build(sn) {
    var season = sn.catalog.seasons.filter(function (s) { return s.id === sn.seasonId; })[0];
    var radios = E.SHARE_MODES.filter(function (m) { return m.id !== 'wished' || api().wishlistEnabled(); }).map(function (m) {
      var id = 'm3fShMode-' + m.id, input = el('input', { type: 'radio', name: 'm3fShMode', id: id, value: m.id, checked: m.id === st.mode ? true : false });
      input.addEventListener('change', function () { st.mode = m.id; generate(); });
      return el('label', { class: 'm3f-sh-opt', for: id }, input, el('span', { class: 'm3f-sh-optbody' }, el('strong', { text: m.label }), el('span', { class: 'm3f-dim', text: m.hint })));
    });
    var link = function (label, hrefFn) { var a = el('a', { class: 'm3f-btn m3f-btn-ghost', 'data-needs-img': '1', target: '_blank', rel: 'noopener noreferrer', href: '#', text: label });
      a.addEventListener('click', function (e) { if (a.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; } a.href = hrefFn(encodeURIComponent(st.caption || '')); }); return a; };
    return el('div', { class: 'm3f-fx-panel m3f-sh-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'm3fShTitle' },
      el('button', { type: 'button', class: 'm3f-fx-close', 'aria-label': 'Cerrar', onclick: function () { close(); } }, icon('x')),
      el('div', { class: 'm3f-sh-side' },
        el('p', { class: 'm3f-fx-kicker', text: season.label }),
        el('h2', { class: 'm3f-fx-title', id: 'm3fShTitle', text: st.mode === 'wished' ? 'Compartir lista de deseos' : 'Compartir colección' }),
        el('p', { class: 'm3f-dim m3f-sh-note', text: 'La imagen se crea en tu navegador con tu progreso GUARDADO' + (sn.dirty ? ' (tus cambios sin guardar no aparecen)' : '') + '. No incluye tu nombre, tu cuenta ni ningún identificador.' }),
        el('fieldset', { class: 'm3f-sh-modes' }, el('legend', { class: 'm3f-sr', text: 'Qué compartir' }), radios),
        el('div', { class: 'm3f-sh-actions' },
          el('button', { type: 'button', class: 'm3f-btn m3f-btn-primary', 'data-needs-img': '1', disabled: true, onclick: download }, el('span', { text: 'Descargar PNG' })),
          canNative() ? el('button', { type: 'button', class: 'm3f-btn m3f-btn-ghost', 'data-needs-img': '1', disabled: true, onclick: nativeShare }, el('span', { text: 'Compartir…' })) : null,
          canCopyImg() ? el('button', { type: 'button', class: 'm3f-btn m3f-btn-ghost', 'data-needs-img': '1', disabled: true, onclick: copyImage }, el('span', { text: 'Copiar imagen' })) : null),
        el('p', { class: 'm3f-dim m3f-sh-note', text: 'Redes sociales: usa «Compartir…» en el móvil, o descarga/copia la imagen y adjúntala. Estos enlaces solo llevan el texto (las redes no permiten adjuntar la imagen por enlace):' }),
        el('div', { class: 'm3f-sh-actions' },
          link('X', function (t) { return 'https://twitter.com/intent/tweet?text=' + t; }),
          link('WhatsApp', function (t) { return 'https://wa.me/?text=' + t; }),
          el('button', { type: 'button', class: 'm3f-btn m3f-btn-ghost', 'data-needs-img': '1', disabled: true, onclick: copyText }, el('span', { text: 'Copiar texto' }))),
        el('p', { class: 'm3f-sh-status m3f-dim', role: 'status', text: '' })),
      el('div', { class: 'm3f-sh-preview', 'aria-live': 'off' }));
  }

  /** open(opener, mode?) — `mode` ('all'|'missing'|'unmastered'|'wished') preselecciona la lista; 'wished' solo si el guardado de deseos está activo. */
  function open(opener, mode) {
    var sn = snap(), A = api(); if (!sn || !sn.ready || st.root) return false;
    st.mode = modeInfo(mode) && (mode !== 'wished' || A.wishlistEnabled()) ? mode : (st.mode === 'wished' && !A.wishlistEnabled() ? 'all' : st.mode);
    st.opener = opener || document.activeElement;
    var root = el('div', { class: 'm3f-fx', id: 'm3fEsShare' }, el('div', { class: 'm3f-fx-back', onclick: function () { close(); } }), build(sn));
    document.body.appendChild(root); st.root = root; document.documentElement.classList.add('m3f-fx-lock');
    st.onKey = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = Array.prototype.slice.call(root.querySelectorAll('button:not([disabled]),input:not([disabled]),a[href]:not([aria-disabled="true"])')); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } else if (!root.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', st.onKey);
    var c = root.querySelector('.m3f-fx-close'); if (c) c.focus();
    generate(); return true;
  }
  function close() {
    if (!st.root) return; st.token++; document.removeEventListener('keydown', st.onKey); st.root.remove(); st.root = null; st.blob = null; st.canvas = null;
    document.documentElement.classList.remove('m3f-fx-lock');
    var op = st.opener; st.opener = null; if (op && op.isConnected) { try { op.focus(); } catch (e) { /* nada */ } }
  }

  window.GeoArmyEspiritusShare = { open: open, close: close, draw: draw, isOpen: function () { return !!st.root; } };
})();

;/* js/espiritus-progress-bridge.js */
/* Mundo 03 — Fortnite · Adaptador PUENTE del progreso de Espíritus para la vista protegida OWNER (apto para producción).
   La vista OWNER corre en un iframe aislado (origen opaco, sin red ni Supabase). Este adaptador cumple el MISMO contrato que
   js/espiritus-progress.js, pero cada operación se la pide por un MessageChannel a la página padre, que es la única que tiene
   la sesión de la cuenta y llama a las RPC (spirit_collection_*, spirit_wishlist_*). El padre valida cada petición
   (acciones permitidas, forma de los datos, cuenta y sesión sin cambios) y el servidor mantiene sus protecciones propias.
   Sin datos simulados: si el padre no habilita el guardado (window.GAF_SPIRITS_FEATURES.enabled !== true), NO hay adaptador y la
   página queda en modo lectura. La página padre define window.GAF_SPIRITS_FEATURES = {enabled, wishlist, members}. */
(function () {
  'use strict';
  var NS = (window.GeoArmyEspiritusProgress = window.GeoArmyEspiritusProgress || {});
  NS.adapters = NS.adapters || {};
  var F = window.GAF_SPIRITS_FEATURES || {};
  var script = document.currentScript, CHANNEL = (script && script.getAttribute('data-channel')) || '';   // el padre pone el canal en la etiqueta del paquete
  var TIMEOUT_MS = 30000;
  var CODES = /^(auth|network|rate|limit|invalid|server|unavailable)$/;
  function fail(code, message) { var e = new Error(message || code); e.code = CODES.test(code) ? code : 'server'; return e; }
  NS.fail = NS.fail || fail;

  function call(action, body) {
    return new Promise(function (resolve, reject) {
      if (!CHANNEL || !window.parent || window.parent === window) { reject(fail('server', 'sin puente')); return; }
      var mc = new MessageChannel(), done = false, timer = setTimeout(function () { finish(function () { reject(fail('network', 'timeout')); }); }, TIMEOUT_MS);
      function finish(fn) { if (done) return; done = true; clearTimeout(timer); try { mc.port1.close(); } catch (e) { /* nada */ } fn(); }
      mc.port1.onmessage = function (ev) {
        var d = ev.data || {};
        finish(function () {
          if (d.ok === true) { resolve(d.data); return; }
          var e = fail(typeof d.code === 'string' ? d.code : 'server', typeof d.message === 'string' ? d.message : 'error'); if (d.partial && typeof d.partial === 'object') e.partial = d.partial; reject(e);
        });
      };
      try { window.parent.postMessage({ type: 'gaf-owner-spirits', channel: CHANNEL, action: action, body: body === undefined ? null : body }, '*', [mc.port2]); }
      catch (e) { finish(function () { reject(fail('server', 'sin puente')); }); }
    });
  }
  function cleanRow(r) {
    if (!r || typeof r.season !== 'string' || typeof r.spirit !== 'string' || typeof r.variant !== 'string') return null;
    return { season: r.season, spirit: r.spirit, variant: r.variant, owned: r.owned === true, mastered: r.mastered === true, wished: r.wished === true,
      rev: Number(r.rev) || 0, updated_at: typeof r.updated_at === 'string' ? r.updated_at : null };
  }
  function cleanRows(list) { return (Array.isArray(list) ? list : []).map(cleanRow).filter(Boolean); }
  function cleanMember(m) {
    if (!m || typeof m.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(m.id)) return null;
    var avatar = typeof m.avatar === 'string' && /^https:\/\//.test(m.avatar) && m.avatar.length <= 400 ? m.avatar : null;
    return { id: m.id, name: String(m.name || 'Miembro').slice(0, 60), avatar: avatar, wished: Math.max(0, Number(m.wished) || 0) };
  }

  var bridge = {
    name: 'owner-bridge', synthetic: false,
    get features() { return { wishlist: F.wishlist === true, members: F.wishlist === true && F.members === true }; },
    get enabled() { return F.enabled === true && !!CHANNEL; },
    session: function () { return call('session').then(function (d) { return d && typeof d.userId === 'string' ? { state: 'signed-in', userId: d.userId, label: null } : { state: 'signed-out' }; }); },
    onSession: function () { return function () {}; },    // si la sesión cambia, el padre destruye este iframe
    load: function () {
      return call('get').then(function (d) { if (!d || !Array.isArray(d.rows)) throw fail('server', 'respuesta inválida'); return { rows: cleanRows(d.rows), serverTime: d.serverTime || null }; });
    },
    save: function (changes, device, expectedUser) {
      return call('save', { changes: changes, device: device || null, expectedUser: expectedUser }).then(function (d) {
        if (!d || !Array.isArray(d.applied) || !Array.isArray(d.conflicts)) throw fail('server', 'respuesta inválida');
        return { applied: cleanRows(d.applied), conflicts: cleanRows(d.conflicts), serverTime: d.serverTime || null };
      }, function (e) { if (e && e.partial) e.partial = { applied: cleanRows(e.partial.applied), conflicts: cleanRows(e.partial.conflicts) }; throw e; });
    },
    sharingGet: function () { return call('sharing-get').then(function (d) { return { enabled: !!(d && d.enabled === true) }; }); },
    sharingSet: function (enabled, expectedUser) {
      if (typeof enabled !== 'boolean') return Promise.reject(fail('invalid', 'invalid_request'));
      return call('sharing-set', { enabled: enabled, expectedUser: expectedUser }).then(function (d) { if (!d || typeof d.enabled !== 'boolean') throw fail('server', 'respuesta inválida'); return { enabled: d.enabled }; });
    },
    membersList: function () { return call('members').then(function (d) { if (!d || !Array.isArray(d.members)) throw fail('server', 'respuesta inválida'); return { members: d.members.map(cleanMember).filter(Boolean) }; }); },
    memberGet: function (memberId) {
      return call('member', { member: memberId }).then(function (d) {
        var m = cleanMember(d && d.member && Object.assign({ wished: 0 }, d.member));
        if (!m || !Array.isArray(d.rows)) throw fail('server', 'respuesta inválida');
        return { member: { id: m.id, name: m.name, avatar: m.avatar }, rows: d.rows.map(function (r) { return r && typeof r.season === 'string' && typeof r.spirit === 'string' && typeof r.variant === 'string' ? { season: r.season, spirit: r.spirit, variant: r.variant } : null; }).filter(Boolean) };
      });
    },
    onRemote: null
  };
  NS.adapters.bridge = bridge;
  NS.pick = function () { return bridge.enabled ? bridge : null; };   // sin habilitación: modo lectura, nunca un simulador
})();

;/* js/espiritus.js */
/* Mundo 03 — Fortnite · Controlador de «Espíritus».
   Pinta el catálogo (data/espiritus.json, normalizado por js/fortnite-espiritus.js) y gestiona el progreso del usuario.
   El progreso se GUARDA A MANO («Guardar progreso») en la cuenta de GEO ARMY mediante un ADAPTADOR (js/espiritus-progress.js; en TEST,
   js/espiritus-progress-mock.js con usuarios sintéticos). Esta interfaz nunca habla con Supabase. No usa estadísticas de Fortnite.
   Todo texto se inserta con textContent (DOM seguro). */
(function () {
  'use strict';
  var UI = window.GeoArmyUI, E = window.GeoArmyEspiritus;
  if (!UI || !E) return;
  var el = UI.el, fill = UI.fill, icon = UI.icon, chip = UI.chip, announce = UI.announce;
  var IS_TEST = !!window.__GAF_TEST_ENV__;
  var CATALOG_URL = 'data/espiritus.json';
  var DEVICE_KEY = 'm3f:espiritus:device';
  var P = window.GeoArmyEspiritusProgress || null;

  UI.ICONS.ghost = '<path d="M6 20.5V10.5a6 6 0 0 1 12 0v10l-2-1.8-2 1.8-2-1.8-2 1.8-2-1.8z"/><circle cx="9.9" cy="10.6" r=".9"/><circle cx="14.1" cy="10.6" r=".9"/>';
  UI.ICONS.save = '<path d="M5 4.5h11.5L19.5 7.5V19a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1z"/><path d="M8 4.5v4.5h7V4.5"/><path d="M8 20v-6h8v6"/>';
  UI.ICONS.star = '<path d="M12 3.6l2.4 5 5.5.8-4 3.9.9 5.5-4.8-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z"/>';
  UI.ICONS.undo = '<path d="M9 7L4.5 11.5 9 16"/><path d="M5 11.5h8.5a5.5 5.5 0 0 1 0 11"/>';

  var $ = function (id) { return document.getElementById(id); };
  var S = { catalog: null, saved: null, draft: null, seasonId: null, q: '', variant: 'all', spirit: 'all', status: 'all', generation: 'all', availability: 'all', sort: 'catalog', view: 'grid',
    confirmReset: false, savedNote: '',
    adapter: null, session: null, owner: null, revs: {}, orphans: 0,
    mem: { enabled: null, busy: false, err: null, list: null, view: null, open: false },
    loaded: false, loading: false, loadError: null, saving: false, saveError: null, keptDraft: false, lastRefresh: 0 };

  /* ---------- progreso en la cuenta (adaptador) ---------- */
  /* Identificador aleatorio de este navegador (sin datos personales): permite saber qué dispositivo hizo el último cambio. */
  var DEVICE = (function () {
    var v = null;
    try { v = window.localStorage.getItem(DEVICE_KEY); } catch (e) { /* sin almacenamiento */ }
    if (!v || !/^[A-Za-z0-9_-]{1,64}$/.test(v)) {
      v = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      try { window.localStorage.setItem(DEVICE_KEY, v); } catch (e) { /* se usa solo en memoria */ }
    }
    return v;
  })();
  function signedIn() { return !!S.session && S.session.state === 'signed-in'; }
  function hasItems() { return !!S.catalog && S.catalog.seasons.some(function (x) { return x.items.length > 0; }); }
  function canEdit() { return signedIn() && S.loaded && !S.saving; }
  /* La lista de deseos solo existe si el servidor la soporta (migración 004 aplicada): sin ella no hay botones, filtro ni modo de compartir. */
  /* Consulta voluntaria de listas de deseos entre miembros: solo si el servidor tiene aplicada la migración 005. */
  function membersEnabled() { return wishlistEnabled() && !!(S.adapter.features && S.adapter.features.members); }
  function wishlistEnabled() { return !!(S.adapter && S.adapter.features && S.adapter.features.wishlist); }
  var ERR_TEXT = {
    network: 'No se pudo conectar con tu cuenta. Tus marcas siguen aquí, sin guardar: comprueba tu conexión y vuelve a pulsar «Guardar progreso».',
    auth: 'Tu sesión terminó. Inicia sesión de nuevo para guardar: tus marcas pendientes se conservan en esta página.',
    rate: 'Has guardado muchas veces en poco tiempo. Espera un minuto y vuelve a pulsar «Guardar progreso».',
    limit: 'Tu colección alcanzó el límite de elementos guardables. Escribe al equipo de GEO ARMY.',
    invalid: 'El servidor rechazó los datos. Recarga la página; si se repite, avisa al equipo de GEO ARMY.',
    server: 'Hubo un error del servidor al guardar. Tus marcas siguen aquí: inténtalo de nuevo en unos minutos.'
  };
  function errInfo(e) { var c = e && e.code && ERR_TEXT[e.code] ? e.code : 'server'; return { code: c, text: ERR_TEXT[c] }; }

  /* ---------- utilidades ---------- */
  function season() { return S.catalog.seasons.filter(function (s) { return s.id === S.seasonId; })[0]; }
  function dirty() { return !!S.catalog && !E.sameProgress(S.draft, S.saved, S.catalog); }
  function fmtDate(iso) {
    var d = new Date(iso); if (isNaN(d)) return null;
    return new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
  }
  function setVar(node, name, hex) { if (hex) node.style.setProperty(name, hex); }

  /* ---------- cabecera: chips y avisos ---------- */
  function renderChips() {
    var list = [];
    if (IS_TEST) list.push(chip('test', 'flask', 'TEST · ' + (S.adapter && S.adapter.synthetic ? 'cuenta sintética' + (signedIn() && S.session.label ? ': ' + S.session.label : '') : 'entorno de pruebas')));
    if (!S.catalog || !hasItems()) { fill($('m3fChips'), list); return; }
    if (!S.adapter) list.push(chip('err', 'alert', 'Guardado no disponible'));
    else if (!S.session) list.push(chip('idle', 'info', 'Comprobando sesión…'));
    else if (!signedIn() && !(S.keptDraft && dirty())) list.push(chip('warn', 'info', 'Sin sesión'));
    else if (S.saving) list.push(chip('idle', 'info', 'Guardando…'));
    else if (S.saveError) list.push(chip('err', 'alert', S.saveError.code === 'auth' ? 'Sesión terminada' : 'Error al guardar'));
    else if (!S.loaded && S.loadError) list.push(chip('err', 'alert', 'Error al cargar tu colección'));
    else if (!S.loaded) list.push(chip('idle', 'info', 'Cargando tu colección…'));
    else if (dirty()) list.push(chip('warn', 'alert', 'Cambios sin guardar'));
    else if (S.loadError) list.push(chip('warn', 'alert', 'No se pudo actualizar'));
    else if (S.saved.savedAt && fmtDate(S.saved.savedAt)) list.push(chip('ok', 'check', 'Guardado · ' + fmtDate(S.saved.savedAt)));
    else list.push(chip('idle', 'info', 'Sin progreso guardado'));
    fill($('m3fChips'), list);
  }
  function banner(tone, ico, title, text) {
    return el('div', { class: 'm3f-banner m3f-tone-' + tone, role: tone === 'err' ? 'alert' : 'status' }, icon(ico),
      el('div', { class: 'm3f-banner-body' }, el('strong', { text: title }), text ? el('span', { text: text }) : null));
  }
  function renderBanner() {
    var b = [];
    if (S.catalog && hasItems()) {
      if (!S.adapter) b.push(banner('err', 'alert', 'El guardado de la colección no está disponible',
        'No hay ningún origen de datos de progreso configurado. Puedes mirar el catálogo, pero no marcar ni guardar.'));
      else if (S.session && !signedIn()) {
        var kept = S.keptDraft && dirty();
        var body = el('div', { class: 'm3f-banner-body' },
          el('strong', { text: kept ? 'Cerraste sesión con cambios sin guardar' : 'Inicia sesión para marcar y guardar tu colección' }),
          el('span', { text: (kept ? 'Siguen en esta página mientras no la cierres: vuelve a iniciar sesión con la misma cuenta para guardarlos. ' : '') +
            'Tu colección se guarda en tu cuenta de GEO ARMY, aparece en todos tus dispositivos y se conserva al cerrar sesión.' + (IS_TEST ? ' En TEST usa el simulador de usuarios, al final de la página.' : '') }));
        if (!IS_TEST && window.GeoArmyAccount && typeof window.GeoArmyAccount.signInWithTwitch === 'function')
          body.appendChild(el('button', { type: 'button', class: 'm3f-btn m3f-btn-primary', onclick: function () { window.GeoArmyAccount.signInWithTwitch(); }, text: 'Iniciar sesión con Twitch' }));
        b.push(el('div', { class: 'm3f-banner m3f-tone-warn', role: 'status' }, icon('info'), body));
      }
      if (S.loadError && !S.loaded) b.push(el('div', { class: 'm3f-banner m3f-tone-err', role: 'alert' }, icon('alert'),
        el('div', { class: 'm3f-banner-body' }, el('strong', { text: 'No se pudo cargar tu colección' }),
          el('span', { text: S.loadError.code === 'network' ? 'Sin conexión con tu cuenta. Tu progreso guardado no se ha tocado.' : 'Hubo un problema al leer tu colección. Tu progreso guardado no se ha tocado.' }),
          el('button', { type: 'button', class: 'm3f-btn m3f-btn-primary', onclick: function () { loadProgress(); }, text: 'Reintentar' }))));
      if (S.saveError) b.push(banner('err', 'alert', S.saveError.code === 'auth' ? 'Tu sesión terminó' : 'No se pudo guardar', S.saveError.text));
      if (S.notice) b.push(banner(S.notice.tone, S.notice.tone === 'warn' ? 'alert' : 'info', S.notice.title, S.notice.text));
    }
    fill($('m3fBanner'), b);
  }

  /* ---------- temporadas ---------- */
  function renderSeasons() {
    var host = $('m3fEsSeasons');
    $('m3fEsSeasonBar').hidden = S.catalog.seasons.length < 2;   // con una sola temporada no hay selector visible
    fill(host, S.catalog.seasons.map(function (s) {
      var on = s.id === S.seasonId;
      return el('button', { type: 'button', role: 'tab', id: 'm3fEsTab-' + s.id, class: 'm3f-tab' + (on ? ' is-on' : ''), 'aria-selected': on ? 'true' : 'false',
        tabindex: on ? '0' : '-1', 'data-season': s.id, onclick: function () { selectSeason(s.id, true); } },
        el('span', { text: s.label }), s.status === 'coming_soon' ? el('span', { class: 'm3f-es-soon', text: 'Próximamente' }) : null);
    }));
  }
  function onSeasonKeys(e) {
    var keys = { ArrowRight: 1, ArrowLeft: -1, Home: 'first', End: 'last' };
    if (!(e.key in keys)) return;
    var ids = S.catalog.seasons.map(function (s) { return s.id; }), i = ids.indexOf(S.seasonId), n;
    n = keys[e.key] === 'first' ? 0 : keys[e.key] === 'last' ? ids.length - 1 : (i + keys[e.key] + ids.length) % ids.length;
    e.preventDefault(); selectSeason(ids[n], true); var t = $('m3fEsTab-' + ids[n]); if (t) t.focus();
  }
  function selectSeason(id, fromUser) {
    if (!S.catalog.seasons.some(function (s) { return s.id === id; })) id = S.catalog.seasons[0].id;
    S.seasonId = id; S.q = ''; S.variant = 'all'; S.spirit = 'all'; S.status = 'all'; S.generation = 'all'; S.availability = 'all'; S.sort = 'catalog'; S.confirmReset = false;
    try { if (fromUser && window.history && history.replaceState) history.replaceState(null, '', '#' + id); } catch (e) { /* sin historial: no pasa nada */ }
    renderSeasons(); setupTools(); render();
    if (fromUser) announce(season().label + (season().status === 'coming_soon' ? ': próximamente.' : ': ' + season().items.length + ' espíritus.'));
  }

  /* ---------- resumen ---------- */
  function statCard(label, big, sub, pct, accent) {
    return el('div', { class: 'm3f-kpi' + (accent ? ' m3f-kpi-accent' : '') },
      el('span', { class: 'm3f-kpi-label', text: label }), el('span', { class: 'm3f-kpi-value', text: big }),
      el('span', { class: 'm3f-kpi-sub', text: sub }),
      el('span', { class: 'm3f-bar', role: 'progressbar', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(pct)) }, el('i', { style: 'width:' + Math.max(0, Math.min(100, pct)) + '%' })));
  }
  function renderStats() {
    var host = $('m3fEsStats'), s = season();
    if (s.status === 'coming_soon') { host.hidden = true; return; }
    var st = E.seasonStats(s, S.draft, S.catalog), pctO = st.total ? st.owned / st.total * 100 : 0, pctM = st.total ? st.mastered / st.total * 100 : 0;
    var variants = el('ul', { class: 'm3f-es-vlist', 'aria-label': 'Progreso por variante' }, st.byVariant.map(function (v) {
      var b = el('button', { type: 'button', class: 'm3f-es-vtile' + (S.variant === v.id ? ' is-on' : ''), 'aria-pressed': S.variant === v.id ? 'true' : 'false',
        'aria-label': v.label + ': ' + v.owned + ' de ' + v.total + ' conseguidos, ' + v.mastered + ' dominados. Filtrar por esta variante',
        onclick: function () { S.variant = S.variant === v.id ? 'all' : v.id; $('m3fEsVariant').value = S.variant; render(); } },
        el('span', { class: 'm3f-es-vname', text: v.label }),
        el('span', { class: 'm3f-es-vnum', text: v.owned + '/' + v.total }),
        el('span', { class: 'm3f-es-vsub', text: v.mastered + ' dominados' }));
      setVar(b, '--vc', v.color); return el('li', {}, b);
    }));
    fill(host, el('div', { class: 'm3f-kpis m3f-es-kpis' },
      statCard('Colección', E.formatPct(st.owned, st.total), st.owned + ' de ' + st.total + ' conseguidos', pctO, true),
      statCard('Conseguidos', st.owned + ' / ' + st.total, st.total - st.owned + ' por conseguir', pctO),
      statCard('Dominados', st.mastered + ' / ' + st.total, E.formatPct(st.mastered, st.total) + ' de la colección', pctM),
      wishlistEnabled() ? statCard('Lista de deseos', String(st.wished), st.wished === 1 ? 'espíritu por conseguir' : 'espíritus por conseguir', st.total ? st.wished / st.total * 100 : 0) : null),
      el('h2', { class: 'm3f-hs-sub', text: 'Por variante' }), variants);
    host.hidden = false;
  }

  /* ---------- guardado manual ---------- */
  function renderSave() {
    var host = $('m3fEsSave'), s = season();
    if (s.status === 'coming_soon') { host.hidden = true; return; }
    var d = dirty(), note;
    if (!S.adapter) note = 'El guardado no está disponible ahora.';
    else if (!S.session) note = 'Comprobando tu sesión…';
    else if (!signedIn()) note = 'Inicia sesión para marcar y guardar tu colección.';
    else if (S.saving) note = 'Guardando tu progreso…';
    else if (S.saveError) note = 'No se guardó. Tus cambios siguen aquí.';
    else if (!S.loaded) note = S.loadError ? 'No se pudo cargar tu colección.' : 'Cargando tu colección…';
    else if (d) note = 'Tienes cambios sin guardar. El progreso no se guarda solo.';
    else if (S.savedNote) note = S.savedNote;
    else note = S.saved.savedAt ? 'Todo guardado en tu cuenta.' : 'Marca los espíritus que tienes y pulsa «Guardar progreso».';
    if (S.orphans) note += S.orphans === 1 ? ' Se conserva 1 marca de un elemento que ya no está en el catálogo.' : ' Se conservan ' + S.orphans + ' marcas de elementos que ya no están en el catálogo.';
    var ready = signedIn() && S.loaded && !S.saving;
    var reset = S.confirmReset
      ? el('div', { class: 'm3f-confirm', role: 'alertdialog', 'aria-label': 'Confirmar reinicio' },
          el('p', { text: '¿Quitar TODAS las marcas de la colección? Se aplicará al pulsar «Guardar progreso»; antes puedes deshacerlo con «Descartar cambios».' }),
          el('div', { class: 'm3f-actions' },
            el('button', { type: 'button', class: 'm3f-btn m3f-btn-danger', id: 'm3fEsResetOk', onclick: doReset, text: 'Sí, quitar todo' }),
            el('button', { type: 'button', class: 'm3f-btn m3f-btn-ghost', onclick: function () { S.confirmReset = false; renderSave(); focusId('m3fEsResetAsk'); }, text: 'Cancelar' })))
      : null;
    fill(host, el('div', { class: 'm3f-card m3f-es-savecard' },
      el('p', { class: 'm3f-es-savenote' + (d ? ' is-dirty' : ''), role: 'status', text: note }),
      el('div', { class: 'm3f-actions m3f-es-saveactions' },
        el('button', { type: 'button', id: 'm3fEsSaveBtn', class: 'm3f-btn m3f-btn-primary', disabled: !d || !ready ? true : false, onclick: doSave }, icon('save'), el('span', { text: S.saving ? 'Guardando…' : (S.saveError && d ? 'Reintentar guardado' : 'Guardar progreso') })),
        el('button', { type: 'button', id: 'm3fEsDiscard', class: 'm3f-btn m3f-btn-ghost', disabled: !d || S.saving, onclick: doDiscard }, icon('undo'), el('span', { text: 'Descartar cambios' })),
        el('button', { type: 'button', id: 'm3fEsShareBtn', class: 'm3f-btn m3f-btn-ghost', disabled: !ready ? true : false, title: ready ? 'Crea una imagen con tu progreso guardado' : 'Inicia sesión y espera a que cargue tu colección',
          onclick: function (e) { if (window.GeoArmyEspiritusShare) window.GeoArmyEspiritusShare.open(e.currentTarget, 'all'); } }, icon('spark'), el('span', { text: 'Compartir colección' })),
        wishlistEnabled() ? el('button', { type: 'button', id: 'm3fEsShareWishBtn', class: 'm3f-btn m3f-btn-ghost', disabled: !ready ? true : false, title: ready ? 'Crea una imagen con tu lista de deseos guardada' : 'Inicia sesión y espera a que cargue tu colección',
          onclick: function (e) { if (window.GeoArmyEspiritusShare) window.GeoArmyEspiritusShare.open(e.currentTarget, 'wished'); } }, icon('star'), el('span', { text: 'Compartir lista de deseos' })) : null,
        el('button', { type: 'button', id: 'm3fEsResetAsk', class: 'm3f-btn m3f-btn-ghost m3f-es-resetbtn', disabled: !ready ? true : false, onclick: function () { S.confirmReset = true; renderSave(); focusId('m3fEsResetOk'); }, text: 'Reiniciar progreso' })),
      reset));
    host.hidden = false;
  }
  function focusId(id) { var n = $(id); if (n) n.focus(); }
  function refreshAll() { renderChips(); renderBanner(); renderStats(); renderSave(); renderMembers(); renderGrid(); }

  function doSave() {
    if (S.saving || !signedIn() || !S.loaded || !S.adapter) return;
    var changes = E.diffRows(S.saved, S.draft, S.catalog, S.revs);
    if (!changes.length) return;
    var uid = S.session.userId;
    var operation = {};
    S.saving = operation; S.saveError = null; S.notice = null; S.savedNote = ''; renderChips(); renderBanner(); renderSave(); renderGrid();
    announce('Guardando tu progreso.');
    function finish(res) {                                         // aplica lo que el servidor confirmó (aplicado o en conflicto)
      if (S.session && S.session.userId !== uid) return;
      E.applyRows(S.saved, S.revs, (res.applied || []).concat(res.conflicts || []), S.catalog);
      var latest = (res.applied || []).concat(res.conflicts || []).map(function (r) { return r.updated_at; }).filter(Boolean).sort().pop();
      if (latest && (!S.saved.savedAt || latest > S.saved.savedAt)) S.saved.savedAt = latest;
    }
    S.adapter.save(changes, DEVICE, uid).then(function (res) {
      if (S.saving !== operation) return;
      S.saving = false; finish(res);
      var conflicts = (res.conflicts || []).filter(function (r) {   // un «conflicto» cuyo valor del servidor ya coincide con lo marcado no lo es
        var wishDiff = wishlistEnabled() && E.isWished(S.draft, seasonOf(r), itemOf(r)) !== (r.wished === true);
        return E.isOwned(S.draft, r.season && seasonOf(r), itemOf(r)) !== r.owned || E.isMastered(S.draft, seasonOf(r), itemOf(r)) !== r.mastered || wishDiff;
      });
      if (conflicts.length) {
        S.notice = { tone: 'warn', title: 'Otro dispositivo cambió ' + conflicts.length + (conflicts.length === 1 ? ' espíritu' : ' espíritus'),
          text: 'No se sobrescribió nada. Se conservaron tus marcas pendientes sobre lo último guardado: revísalas y vuelve a pulsar «Guardar progreso».' };
        S.savedNote = '';
        announce('Hay ' + conflicts.length + ' cambios en conflicto con otro dispositivo. Revisa y vuelve a guardar.');
      } else {
        S.savedNote = 'Progreso guardado en tu cuenta' + (S.adapter.synthetic ? ' (cuenta sintética de pruebas).' : '.');
        announce('Progreso guardado.');
      }
      refreshAll(); focusId('m3fEsSaveBtn');
    }, function (e) {
      if (S.saving !== operation) return;
      S.saving = false; if (e && e.partial) finish(e.partial);
      S.saveError = errInfo(e);
      if (S.saveError.code === 'auth') { S.keptDraft = true; S.session = { state: 'signed-out' }; }
      refreshAll(); announce('No se pudo guardar el progreso.'); focusId('m3fEsSaveBtn');
    });
  }
  /* Una fila del servidor → (temporada, id de tarjeta) del catálogo actual. */
  function seasonOf(r) { return r.season; }
  function itemOf(r) {
    var sn = S.catalog.seasons.filter(function (x) { return x.id === r.season; })[0];
    var it = sn && sn.items.filter(function (i) { return i.spiritId === r.spirit && i.variant === r.variant; })[0];
    return it ? it.id : null;
  }
  function doDiscard() {
    S.draft = E.cloneProgress(S.saved); S.savedNote = 'Cambios descartados.'; S.notice = null; S.saveError = null;
    refreshAll(); announce('Cambios descartados.');
  }
  function doReset() {
    S.draft = E.emptyProgress(); S.confirmReset = false; S.notice = null;
    S.savedNote = dirty() ? 'Marcas quitadas. Pulsa «Guardar progreso» para confirmarlo o «Descartar cambios» para deshacerlo.' : 'No había marcas que quitar.';
    refreshAll(); announce('Marcas quitadas. Falta guardar.');
  }

  /* ---------- carga y sincronización con la cuenta ---------- */
  function resetProgress() {
    S.saving = false; S.loading = false;
    S.saved = E.emptyProgress(); S.draft = E.emptyProgress(); S.revs = {}; S.orphans = 0; S.loaded = false; S.keptDraft = false;
    S.saveError = null; S.loadError = null; S.notice = null; S.savedNote = ''; S.confirmReset = false;
    S.mem = { enabled: null, busy: false, err: null, list: null, view: null, open: false };
  }
  function applySession(sess) {
    var prevOwner = S.owner;
    S.session = sess;
    if (sess.state === 'signed-in') {
      if (prevOwner && prevOwner !== sess.userId) resetProgress();        // otra cuenta: jamás se arrastran marcas ni cambios ajenos
      S.owner = sess.userId; S.saveError = null;
      loadProgress();
    } else if (S.loaded && dirty()) {
      S.keptDraft = true;                                                 // se conservan en memoria SOLO para la misma cuenta
    } else { resetProgress(); S.owner = null; }
    if (S.catalog) { if (hasItems()) { refreshAll(); } }
  }
  function loadProgress() {
    if (!S.catalog || !S.adapter || !signedIn() || S.loading || S.saving || !hasItems()) return;
    var uid = S.session.userId, first = !S.loaded, operation = {};
    S.loading = operation; S.loadError = null; if (first) { renderChips(); renderBanner(); renderSave(); renderGrid(); }
    S.adapter.load().then(function (res) {
      if (S.loading !== operation) return;
      S.loading = false; S.lastRefresh = Date.now();
      if (!signedIn() || S.session.userId !== uid) return;                // la sesión cambió mientras se cargaba: se descarta
      var server = E.rowsToProgress(res.rows, S.catalog);
      if (first && !S.keptDraft) {
        S.saved = server.progress; S.draft = E.cloneProgress(server.progress);
      } else {
        var wasDirty = dirty(), rb = E.rebase(S.saved, S.draft, server.progress, S.catalog);
        S.saved = server.progress; S.draft = rb.draft; S.keptDraft = false;
        if (rb.conflicts) {
          S.notice = { tone: 'warn', title: 'Otro dispositivo cambió ' + rb.conflicts + (rb.conflicts === 1 ? ' espíritu' : ' espíritus') + ' que también tocaste',
            text: 'Se conservaron tus marcas pendientes sobre lo último guardado. Revísalas y pulsa «Guardar progreso» si son las correctas.' };
          announce('Hay cambios de otro dispositivo en espíritus que también tocaste. Revisa tus marcas.');
        } else if (rb.remoteChanges) {
          S.notice = null;
          S.savedNote = wasDirty ? 'Se actualizó desde otro dispositivo; tus cambios pendientes se mantienen.' : 'Colección actualizada desde otro dispositivo.';
          announce('Colección actualizada desde otro dispositivo.');
        }
      }
      S.revs = server.revs; S.orphans = server.orphans; S.loaded = true; S.owner = uid;
      refreshAll();
    }, function (e) {
      if (S.loading !== operation) return;
      S.loading = false; S.lastRefresh = Date.now();
      if (e && e.code === 'auth') { S.session = { state: 'signed-out' }; if (S.loaded && dirty()) S.keptDraft = true; else resetProgress(); }
      else S.loadError = { code: (e && e.code) || 'server' };
      refreshAll();
    });
  }
  /* Sincronización entre dispositivos: al volver a la pestaña, al recuperar la conexión y cuando otro dispositivo guarda. */
  function softRefresh(force) {
    if (!S.loaded || S.loading || S.saving || !signedIn()) return;
    if (!force && Date.now() - S.lastRefresh < 4000) return;
    loadProgress();
  }
  function startSession() {
    if (!S.adapter) { if (S.catalog) refreshAll(); return; }   // sin adaptador (guardado no habilitado): solo lectura
    S.adapter.session().then(applySession, function (e) { S.session = { state: 'signed-out' }; S.loadError = { code: (e && e.code) || 'server' }; if (S.catalog) refreshAll(); });
    S.adapter.onSession(applySession);
    if (typeof S.adapter.onRemote === 'function') S.adapter.onRemote(function () { softRefresh(true); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') softRefresh(false); });
    window.addEventListener('online', function () { softRefresh(true); });
  }

  /* ---------- buscador y filtros ---------- */
  function fillSelect(id, options, value) {
    var sel = $(id); fill(sel, options.map(function (o) { return el('option', { value: o.id, text: o.label }); })); sel.value = value;
  }
  function setupTools() {
    var s = season(); if (s.status === 'coming_soon') return;
    fillSelect('m3fEsVariant', [{ id: 'all', label: 'Todas' }].concat(S.catalog.variants.filter(function (v) { return s.items.some(function (i) { return i.variant === v.id; }); }).map(function (v) { return { id: v.id, label: v.label }; })), 'all');
    fillSelect('m3fEsSpirit', [{ id: 'all', label: 'Todos' }].concat(s.spirits.map(function (sp) { return { id: sp.id, label: sp.name }; })), 'all');
    var gens = E.generationsIn(S.catalog, s), av = E.availabilityIn(s);
    $('m3fEsGenWrap').hidden = !gens.length; $('m3fEsAvailWrap').hidden = !av.length;     // sin datos no se ofrecen filtros vacíos
    fillSelect('m3fEsGen', [{ id: 'all', label: 'Todas' }].concat(gens.map(function (g) { return { id: g.id, label: g.label }; }), s.items.some(function (i) { return !i.generation; }) && gens.length ? [{ id: 'none', label: 'Sin indicar' }] : []), 'all');
    fillSelect('m3fEsAvail', [{ id: 'all', label: 'Todas' }].concat(av), 'all');
    fillSelect('m3fEsStatus', E.STATUSES.filter(function (x) { return x.id !== 'wished' || wishlistEnabled(); }), 'all');
    fillSelect('m3fEsSort', E.SORTS, 'catalog');
    $('m3fEsSearch').value = '';
  }
  function bindTools() {
    var timer;
    $('m3fEsSearch').addEventListener('input', function (e) { S.q = e.target.value; clearTimeout(timer); timer = setTimeout(renderGrid, 90); });
    [['m3fEsVariant', 'variant'], ['m3fEsSpirit', 'spirit'], ['m3fEsGen', 'generation'], ['m3fEsAvail', 'availability'], ['m3fEsStatus', 'status'], ['m3fEsSort', 'sort']].forEach(function (p) {
      $(p[0]).addEventListener('change', function (e) { S[p[1]] = e.target.value; render(); });
    });
    ['Grid', 'List'].forEach(function (k) {
      $('m3fEsView' + k).addEventListener('click', function () { S.view = k === 'Grid' ? 'grid' : 'list'; renderView(); renderGrid(); });
    });
  }
  function renderView() {
    [['Grid', 'grid'], ['List', 'list']].forEach(function (p) {
      var b = $('m3fEsView' + p[0]), on = S.view === p[1]; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function clearFilters() {
    S.q = ''; S.variant = 'all'; S.spirit = 'all'; S.status = 'all'; S.generation = 'all'; S.availability = 'all'; $('m3fEsSearch').value = '';
    $('m3fEsVariant').value = 'all'; $('m3fEsSpirit').value = 'all'; $('m3fEsStatus').value = 'all'; $('m3fEsGen').value = 'all'; $('m3fEsAvail').value = 'all'; render();
  }

  /* ---------- tarjetas ---------- */
  function placeholderArt() {
    var s = el('span', { class: 'm3f-es-noimg', role: 'img', 'aria-label': 'Imagen pendiente' }, icon('ghost'), el('span', { text: 'Imagen pendiente' })); return s;
  }
  function art(item) {
    if (!item.image) return placeholderArt();
    var img = el('img', { src: E.assetUrl(item.image), alt: '', width: '183', height: '164', loading: 'lazy', decoding: 'async' });
    img.addEventListener('error', function () { if (img.parentNode) img.parentNode.replaceChild(placeholderArt(), img); });
    return img;
  }
  function check(item, kind, on) {
    var id = 'es-' + kind + '-' + item.id, label = kind === 'owned' ? 'Conseguido' : 'Dominado';
    var input = el('input', { type: 'checkbox', id: id, 'data-id': item.id, 'data-kind': kind, checked: on ? true : false, disabled: canEdit() ? false : true, 'aria-label': label + ': ' + item.name });
    input.addEventListener('change', onToggle);
    return el('label', { class: 'm3f-es-check m3f-es-check--' + kind, for: id }, input, el('span', { class: 'm3f-es-box', 'aria-hidden': 'true' }, icon('check')), el('span', { text: label }));
  }
  function wishCheck(item, owned, on) {
    var id = 'es-wished-' + item.id;
    var input = el('input', { type: 'checkbox', id: id, 'data-id': item.id, 'data-kind': 'wished', checked: on ? true : false, disabled: canEdit() && !owned ? false : true, 'aria-label': 'Deseado: ' + item.name });
    input.addEventListener('change', onToggle);
    return el('label', { class: 'm3f-es-check m3f-es-check--wished', for: id, title: owned ? 'Ya lo tienes: no hace falta desearlo' : null }, input, el('span', { class: 'm3f-es-box', 'aria-hidden': 'true' }, icon('star')), el('span', { text: 'Deseado' }));
  }
  function card(item, spiritStat) {
    var o = E.isOwned(S.draft, S.seasonId, item.id), m = E.isMastered(S.draft, S.seasonId, item.id);
    var vcolor = (S.catalog.variants.filter(function (v) { return v.id === item.variant; })[0] || {}).color;
    var wish = wishlistEnabled() ? E.isWished(S.draft, S.seasonId, item.id) : false;
    var c = el('article', { class: 'm3f-es-card' + (o ? ' is-owned' : '') + (m ? ' is-mastered' : '') + (wish ? ' is-wished' : ''), 'data-item': item.id },
      el('div', { class: 'm3f-es-art', 'data-open': item.id }, art(item), el('span', { class: 'm3f-es-vtag', text: item.variantLabel }),
        m ? el('span', { class: 'm3f-es-star' }, icon('star'), el('span', { text: 'Dominado' })) : null,
        item.availability && item.availability !== 'available' ? el('span', { class: 'm3f-es-av m3f-fx-av--' + item.availability, text: E.availabilityLabel(item.availability) }) : null),
      el('div', { class: 'm3f-es-body' },
        el('h3', { class: 'm3f-es-name' }, el('button', { type: 'button', class: 'm3f-es-open', 'data-open': item.id, 'aria-haspopup': 'dialog', 'aria-label': 'Ver ficha de ' + item.name, text: item.name })),
        el('p', { class: 'm3f-es-sub', text: item.spiritName + ' · ' + spiritStat.owned + '/' + spiritStat.total }),
        item.generation ? el('p', { class: 'm3f-es-gen', text: item.info.generationLabel }) : null,
        el('div', { class: 'm3f-es-checks' }, check(item, 'owned', o), check(item, 'mastered', m), wishlistEnabled() ? wishCheck(item, o, wish) : null)));
    setVar(c, '--vc', vcolor); return c;
  }
  /* Marcar/desmarcar (tarjetas y ficha comparten esta ruta): solo cambia el borrador; se guarda con «Guardar progreso». */
  function applyToggle(id, kind, on) {
    if (!canEdit()) return false;
    if (kind === 'wished') { if (!wishlistEnabled() || !E.setWished(S.draft, S.seasonId, id, on)) return false; }
    else if (kind === 'owned') E.setOwned(S.draft, S.seasonId, id, on); else E.setMastered(S.draft, S.seasonId, id, on);
    S.savedNote = ''; S.confirmReset = false; S.saveError = null; S.notice = null;
    renderChips(); renderBanner(); renderStats(); renderSave(); renderGrid();
    return true;
  }
  function onToggle(e) {
    var keep = e.target.id;
    if (!applyToggle(e.target.getAttribute('data-id'), e.target.getAttribute('data-kind'), e.target.checked)) { e.target.checked = !e.target.checked; return; }
    focusId(keep);
  }
  function editHint() {
    if (!S.adapter) return 'El guardado no está disponible ahora: puedes ver la ficha, pero no marcar.';
    if (!S.session) return 'Comprobando tu sesión…';
    if (!signedIn()) return 'Inicia sesión para marcar y guardar tu colección.';
    if (S.saving) return 'Guardando tu progreso…';
    if (!S.loaded) return S.loadError ? 'No se pudo cargar tu colección.' : 'Cargando tu colección…';
    return '';
  }
  function openFromGrid(e) {
    var t = e.target.closest ? e.target.closest('[data-open]') : null; if (!t || !window.GeoArmyEspiritusFicha) return;
    window.GeoArmyEspiritusFicha.open(t.getAttribute('data-open'), t.matches('button') ? t : (t.closest('.m3f-es-card') || t).querySelector('.m3f-es-open'));
  }
  function renderGrid() {
    var s = season(), host = $('m3fEsGrid'), state = $('m3fEsState'), count = $('m3fEsCount');
    if (s.status === 'coming_soon') return;
    var items = E.filterItems(s, S.draft, { q: S.q, variant: S.variant, spirit: S.spirit, status: S.status, generation: S.generation, availability: S.availability, sort: S.sort });
    var stats = E.seasonStats(s, S.draft, S.catalog), bySp = {}; stats.bySpirit.forEach(function (x) { bySp[x.id] = x; });
    count.textContent = 'Mostrando ' + items.length + ' de ' + s.items.length + ' espíritus';
    host.className = 'm3f-es-grid' + (S.view === 'list' ? ' is-list' : '');
    if (!items.length) {
      fill(host); host.hidden = true;
      fill(state, el('div', { class: 'm3f-empty' }, icon('search'), el('strong', { text: 'Ningún espíritu coincide' }),
        el('span', { class: 'm3f-dim', text: 'Prueba con otra búsqueda o quita los filtros.' }),
        el('button', { type: 'button', class: 'm3f-btn m3f-btn-ghost', onclick: clearFilters, text: 'Limpiar filtros' })));
      state.className = 'm3f-es-state'; return;
    }
    fill(state); state.className = 'm3f-es-state';
    fill(host, items.map(function (i) { return card(i, bySp[i.spiritId]); })); host.hidden = false;
    S.visible = items; if (window.GeoArmyEspiritusFicha) window.GeoArmyEspiritusFicha.refresh();
  }

  /* ---------- estados ---------- */
  function showComing(s) {
    ['m3fEsStats', 'm3fEsSave', 'm3fEsTools', 'm3fEsGrid', 'm3fEsCal'].forEach(function (id) { $(id).hidden = true; });
    fill($('m3fEsGrid'));
    var msg = s.message || ('Próximamente — Nueva colección de ' + s.label);
    fill($('m3fEsState'), el('div', { class: 'm3f-empty m3f-es-coming' }, icon('clock'), el('strong', { text: msg }),
      el('span', { class: 'm3f-dim', text: 'Los espíritus aparecerán aquí en cuanto se publiquen.' })));
    $('m3fEsState').className = 'm3f-es-state';
  }
  function showError() {
    var cal = $('m3fEsCal'), empty = $('m3fEsCalendarEmpty'); if (cal) { cal.hidden = true; fill(cal); } if (empty) { empty.hidden = false; empty.textContent = 'El catálogo todavía no está disponible.'; }
    ['m3fEsStats', 'm3fEsSave', 'm3fEsTools', 'm3fEsGrid'].forEach(function (id) { $(id).hidden = true; });
    fill($('m3fEsGrid'));
    fill($('m3fEsSeasons')); $('m3fEsMain').setAttribute('aria-busy', 'false');
    fill($('m3fEsState'), el('div', { class: 'm3f-empty', role: 'alert' }, icon('alert'), el('strong', { text: 'No se pudo cargar el catálogo de espíritus' }),
      el('span', { class: 'm3f-dim', text: 'Revisa tu conexión e inténtalo de nuevo. Tu progreso guardado no se ha tocado.' }),
      el('button', { type: 'button', class: 'm3f-btn m3f-btn-primary', onclick: load, text: 'Reintentar' })));
    $('m3fEsState').className = 'm3f-es-state'; renderChips();
  }
  function showLoading() {
    var sk = []; for (var i = 0; i < 6; i++) sk.push(el('div', { class: 'm3f-es-card is-skel' }, el('span', { class: 'm3f-skel s-art' }), el('span', { class: 'm3f-skel s-name' }), el('span', { class: 'm3f-skel s-line' })));
    fill($('m3fEsState'), el('div', { class: 'm3f-es-grid', 'aria-hidden': 'true' }, sk)); $('m3fEsState').className = 'm3f-es-state is-loading';
  }

  /* ---------- render principal ---------- */
  function render() {
    var s = season(); $('m3fEsMain').setAttribute('aria-busy', 'false');
    renderChips(); renderBanner(); renderCredit(); renderPending();
    if (s.status === 'coming_soon') { showComing(s); renderCalendar(); return; }
    $('m3fEsTools').hidden = false; fill($('m3fEsState')); $('m3fEsState').className = 'm3f-es-state';
    renderView(); renderStats(); renderSave(); renderCalendar(); renderMembers(); renderGrid();
  }
  /* ---------- espíritus anunciados sin combinación espíritu–variante confirmada (solo lectura: sin tarjeta, sin marcas, sin guardado) ---------- */
  function renderPending() {
    var host = $('m3fEsPending'); if (!host) return;
    var s = S.catalog && season(), list = (s && s.pending) || [];
    if (!list.length) { host.hidden = true; fill(host); return; }
    var src = {}; (S.catalog.sources || []).forEach(function (x) { src[x.id] = x; });
    var rows = list.map(function (p) {
      var i = p.info || {};
      return el('li', { class: 'm3f-cal-row' }, el('strong', { text: p.name }),
        i.generationLabel ? el('span', { class: 'm3f-cal-type', text: i.generationLabel }) : null,
        i.ability && i.ability.text ? el('span', { class: 'm3f-dim m3f-cal-note', text: (i.ability.name ? i.ability.name + ': ' : '') + i.ability.text }) : null);
    });
    var vars = (S.catalog.variants || []).filter(function (v) { return v.effect; }).map(function (v) {
      return el('li', { class: 'm3f-cal-row' }, el('strong', { text: v.label }), el('span', { class: 'm3f-dim m3f-cal-note', text: v.effect }));
    });
    var used = {}; list.forEach(function (p) { if (p.info && p.info.source) used[p.info.source] = true; }); (S.catalog.variants || []).forEach(function (v) { if (v.source) used[v.source] = true; });
    var notes = Object.keys(used).map(function (id) { var x = src[id]; if (!x) return null;
      return el('p', { class: 'm3f-fineprint' }, 'Fuente de los datos: ', x.url ? el('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer', text: x.label }) : x.label, x.date ? ' (' + E.formatDate(x.date) + ')' : '', x.note ? '. ' + x.note : ''); });
    var kids = [el('h2', { class: 'm3f-hs-sub', id: 'm3fEsPendTitle', text: 'Espíritus anunciados · variantes por confirmar' }),
      el('p', { class: 'm3f-dim', text: 'Todavía no están confirmadas las combinaciones de espíritu y variante, así que por ahora no se pueden marcar ni guardar. Rareza, imágenes y fechas siguen pendientes.' }),
      el('ul', { class: 'm3f-cal-list' }, rows)];
    if (vars.length) kids.push(el('h3', { class: 'm3f-cal-weekhead', text: 'Variantes anunciadas' }), el('ul', { class: 'm3f-cal-list' }, vars));
    fill(host, kids.concat(notes)); host.hidden = false;
  }
  /* ---------- calendario semanal de llegadas, regresos y retiradas (solo con fechas del catálogo; nunca inventadas) ---------- */
  function renderCalendar() {
    var host = $('m3fEsCal'), s = season();
    if (!host) return;
    if (!s || s.status === 'coming_soon' || !(s.calendar || []).length) { host.hidden = true; fill(host); var empty = $('m3fEsCalendarEmpty'); if (empty) empty.hidden = false; return; }
    var view = E.calendarWeeks(s, E.isoToday()), byItem = {}; s.items.forEach(function (i) { byItem[i.id] = i; });
    function row(c) {
      var sp = byItem[c.itemIds[0]], label = sp ? sp.spiritName + (c.variant && sp.variantLabel ? ' · ' + sp.variantLabel : '') : c.spiritId;
      return el('li', { class: 'm3f-cal-row' }, el('time', { class: 'm3f-cal-date', datetime: c.date, text: E.formatDate(c.date) }),
        el('span', { class: 'm3f-cal-type m3f-cal-type--' + c.type, text: c.typeLabel }),
        el('button', { type: 'button', class: 'm3f-cal-name m3f-es-open', 'data-open': c.itemIds[0], 'aria-haspopup': 'dialog', text: label }),
        c.note ? el('span', { class: 'm3f-dim m3f-cal-note', text: c.note }) : null,
        c.source ? el('a', { class: 'm3f-cal-src', href: c.source, target: '_blank', rel: 'noopener noreferrer', text: 'Fuente de los datos' }) : null);
    }
    function week(w) {
      return el('section', { class: 'm3f-cal-week' + (w.current ? ' is-current' : ''), 'data-week': w.start, 'aria-label': 'Semana del ' + E.formatDate(w.start) + ' al ' + E.formatDate(w.end) },
        el('h3', { class: 'm3f-cal-weekhead' }, el('span', { text: 'Semana del ' + E.formatDate(w.start) + ' al ' + E.formatDate(w.end) }), w.current ? el('span', { class: 'm3f-cal-now', text: 'Esta semana' }) : null),
        el('ul', { class: 'm3f-cal-list' }, w.entries.map(row)));
    }
    var kids = [el('h2', { class: 'm3f-hs-sub', id: 'm3fEsCalTitle', text: 'Calendario semanal: llegadas, regresos y retiradas' })];
    if (view.weeks.length) view.weeks.forEach(function (w) { kids.push(week(w)); });
    else kids.push(el('p', { class: 'm3f-dim', text: 'No hay próximas fechas confirmadas.' }));
    if (view.past.length) kids.push(el('details', { class: 'm3f-cal-past' }, el('summary', { text: 'Semanas pasadas (' + view.past.length + ')' }), view.past.map(week)));
    fill(host, kids); host.hidden = false; var empty = $('m3fEsCalendarEmpty'); if (empty) empty.hidden = true;
  }
  /* ---------- listas de deseos de otros miembros (voluntario, solo lectura) ---------- */
  var MEM_ERR = {
    auth: 'Tu sesión terminó. Inicia sesión de nuevo.', rate: 'Demasiadas consultas seguidas. Espera un minuto.', network: 'No se pudo conectar. Inténtalo de nuevo.',
    unavailable: 'Esta lista ya no está disponible: el miembro dejó de compartirla o no tiene deseos pendientes.', invalid: 'No se pudo completar la consulta.', server: 'Hubo un error del servidor. Inténtalo más tarde.'
  };
  function memErr(e) { return MEM_ERR[e && e.code] ? e.code : 'server'; }
  function memRun(task, onOk) {
    if (S.mem.busy) return; var uid = S.session && S.session.userId;
    S.mem.busy = true; S.mem.err = null; renderMembers();
    task().then(function (r) { S.mem.busy = false; if (!signedIn() || S.session.userId !== uid) return; onOk(r); renderMembers(); },
      function (e) { S.mem.busy = false; if (e && e.code === 'auth') { renderMembers(); return; } S.mem.err = memErr(e); if (S.mem.err === 'unavailable') S.mem.view = null; renderMembers(); });
  }
  function loadSharing() {
    if (S.mem.enabled !== null || S.mem.busy) return;
    memRun(function () { return S.adapter.sharingGet(); }, function (r) { S.mem.enabled = r.enabled; });
  }
  function toggleSharing(on) { var uid = S.session.userId; memRun(function () { return S.adapter.sharingSet(on, uid); }, function (r) { S.mem.enabled = r.enabled; }); }
  function openMembers() { S.mem.open = true; S.mem.view = null; memRun(function () { return S.adapter.membersList(); }, function (r) { S.mem.list = r.members; }); }
  function openMember(id) { memRun(function () { return S.adapter.memberGet(id); }, function (r) { S.mem.view = r; }); }
  function renderMembers() {
    var host = $('m3fEsMembers'); if (!host) return;
    var s = S.catalog && season();
    if (!membersEnabled() || !signedIn() || !s || s.status === 'coming_soon') { host.hidden = true; fill(host); return; }
    if (S.mem.enabled === null && !S.mem.busy && !S.mem.err) setTimeout(loadSharing, 0);
    var m = S.mem, kids = [el('h2', { class: 'm3f-hs-sub', id: 'm3fEsMembersTitle', text: 'Listas de deseos de otros miembros' }),
      el('p', { class: 'm3f-dim', text: 'Es voluntario y está desactivado por defecto. Si lo activas, los miembros con sesión podrán ver solo los espíritus que deseas y aún no tienes (nunca lo que ya tienes ni lo que dominas). Puedes desactivarlo cuando quieras y deja de verse al instante.' }),
      el('label', { class: 'm3f-check m3f-es-share-toggle' },
        el('input', { type: 'checkbox', id: 'm3fEsShareOn', checked: m.enabled === true ? true : null, disabled: m.enabled === null || m.busy ? true : null,
          onchange: function (e) { toggleSharing(e.target.checked); } }),
        el('span', { text: 'Permitir que otros miembros vean mi lista de deseos' }))];
    if (m.err) kids.push(el('p', { class: 'm3f-es-memerr', role: 'alert', text: MEM_ERR[m.err] }));
    if (m.view) {
      var items = m.view.rows.filter(function (r) { return r.season === s.id; }).map(function (r) { return s.items.filter(function (i) { return i.spiritId === r.spirit && i.variant === r.variant; })[0]; }).filter(Boolean);
      kids.push(el('div', { class: 'm3f-es-memview' },
        el('h3', { text: 'Lista de deseos de ' + m.view.member.name }),
        items.length ? el('ul', { class: 'm3f-es-memlist' }, items.map(function (i) { return el('li', {}, el('button', { type: 'button', class: 'm3f-es-open', 'data-open': i.id, 'aria-haspopup': 'dialog', text: i.name })); }))
          : el('p', { class: 'm3f-dim', text: 'Sus deseos no están en esta colección.' }),
        el('button', { type: 'button', class: 'm3f-btn m3f-btn-ghost', id: 'm3fEsMemBack', onclick: function () { S.mem.view = null; renderMembers(); focusId('m3fEsMemOpen'); }, text: 'Volver a la lista' })));
    } else if (m.open && m.list) {
      kids.push(m.list.length
        ? el('ul', { class: 'm3f-es-memlist', 'aria-label': 'Miembros que comparten su lista' }, m.list.map(function (x) { return el('li', {}, el('button', { type: 'button', class: 'm3f-btn m3f-btn-ghost m3f-es-mem', 'data-member': x.id, disabled: m.busy ? true : null, onclick: function () { openMember(x.id); },
          text: x.name + ' · ' + x.wished + (x.wished === 1 ? ' deseo' : ' deseos') })); }))
        : el('p', { class: 'm3f-dim', id: 'm3fEsMemEmpty', text: 'Todavía nadie comparte su lista de deseos.' }));
    }
    if (!m.view) kids.push(el('div', { class: 'm3f-actions' }, el('button', { type: 'button', id: 'm3fEsMemOpen', class: 'm3f-btn m3f-btn-ghost', disabled: m.busy ? true : null, onclick: openMembers, text: m.open ? 'Actualizar lista de miembros' : 'Ver listas de otros miembros' })));
    fill(host, kids); host.hidden = false;
  }
  function renderCredit() {
    var s = season(), c = s && s.imageCredit;
    $('m3fEsCredit').textContent = c ? ('Imágenes: ' + c.source + (c.owner ? ' Propiedad de ' + c.owner + '.' : '') + (c.permission ? ' ' + c.permission : '')) : '';
    $('m3fEsCredit').hidden = !c;
    if (S.catalog.disclaimer) $('m3fEsLegal').textContent = S.catalog.disclaimer;
  }
  function rules() {
    var r = [
      'Cada tarjeta es un espíritu en una variante (las variantes las define el catálogo). «Conseguido» y «Dominado» se marcan por separado en cada una.',
      'Dominar un espíritu implica tenerlo: al marcar «Dominado» se marca también «Conseguido», y al quitar «Conseguido» se quita «Dominado».',
      'El porcentaje de colección es conseguidos ÷ total de espíritus de la colección.',
      'Tus marcas NO se guardan solas: pulsa «Guardar progreso». Se guardan en tu cuenta de GEO ARMY (hace falta iniciar sesión), aparecen en todos tus dispositivos y se conservan al cerrar sesión. Nadie más puede ver ni cambiar tu colección. No dan recompensas.' + (IS_TEST ? ' En TEST se usa una cuenta sintética y un servidor simulado en este navegador.' : ''),
      'Si guardas desde dos dispositivos a la vez, nada se sobrescribe en silencio: la página te avisa de lo que cambió en el otro y conserva tus marcas pendientes para que las revises.',
      'Mientras no haya espíritus publicados (hoy, la colección de Infinite S1) se muestra «Próximamente»: no se inventan espíritus, cantidades, variantes, fechas ni ubicaciones. Todo dato (generación, disponibilidad, habilidad, ubicación, calendario) sale del catálogo y solo aparece si está confirmado.',
      'Disponibilidad: «Disponible», «Próximamente» o «Retirado temporalmente». El calendario muestra cuándo llega, regresa o se retira un espíritu, con fecha y fuente identificada.',
      'Lista de deseos: marca «Deseado» en los espíritus que aún no tienes (lo que ya tienes no se puede desear, y al conseguirlo sale de la lista). Se guarda con «Guardar progreso» y puedes compartirla como imagen.',
      'Los espíritus nuevos se añaden desde el catálogo (data/espiritus.json) sin tocar la página. Cuando el catálogo cambia, tu progreso se conserva: las marcas de elementos retirados se guardan igualmente por si vuelven.'
    ];
    fill($('m3fEsRules'), r.map(function (t) { return el('li', { text: t }); }));
  }

  /* ---------- carga ---------- */
  function load() {
    showLoading(); $('m3fEsMain').setAttribute('aria-busy', 'true');
    /* Vista protegida OWNER: el catálogo viaja dentro de la página (el iframe aislado no puede hacer peticiones). */
    var embedded = document.getElementById('gafCatalog');
    (embedded ? new Promise(function (res, rej) { try { res(JSON.parse(embedded.textContent)); } catch (e) { rej(e); } })
      : fetch(CATALOG_URL, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }))
      .then(function (raw) {
        S.catalog = E.normalizeCatalog(raw);
        resetProgress();
        var want = (location.hash || '').replace('#', '');
        var first = S.catalog.seasons.filter(function (s) { return s.status === 'available'; })[0] || S.catalog.seasons[0];
        S.seasonId = S.catalog.seasons.some(function (s) { return s.id === want; }) ? want : first.id;
        renderSeasons(); setupTools(); render();
        var oddsPane=$('m3fEsOddsPane');if(oddsPane&&!oddsPane.hidden)renderOdds(oddsPane);
        if (S.session && signedIn()) { S.owner = null; loadProgress(); }
      })
      .catch(function () { S.catalog = null; showError(); });
  }

  /* Presentation only: move existing nodes, preserve all handlers and the unsaved draft. */
  var SECTION_CSS=".m3f-es-section-layout{display:grid;grid-template-columns:minmax(150px,182px) minmax(0,1fr);gap:16px;align-items:start;width:100%}\n.m3f-es-section-nav{position:sticky;top:84px;display:flex;flex-direction:column;gap:6px;padding:10px;border:1px solid #29364a;border-radius:14px;background:#111a29;min-width:0}\n.m3f-es-section-label{padding:5px 8px;font:700 10px/1.5 Inter,system-ui,sans-serif;color:#a7b8cc;letter-spacing:.08em;text-transform:uppercase}\n.m3f-es-section-nav button{display:flex;align-items:center;gap:9px;width:100%;text-align:left;border:1px solid transparent;border-radius:9px;background:transparent;color:#c8d6e7;padding:11px 10px;min-height:44px;font:600 13px/1.3 Inter,system-ui,sans-serif;cursor:pointer}\n.m3f-es-section-nav button[aria-selected=\"true\"]{background:#173c3e;border-color:#28615e;color:#8ff4e3}\n.m3f-es-section-nav button:hover{background:#1b3040}.m3f-es-section-nav button:focus-visible{outline:2px solid #6de8d4;outline-offset:2px}\n.m3f-es-section-nav svg{width:17px;height:17px;flex:none}\n.m3f-es-section-pane{display:flex;flex-direction:column;gap:16px;min-width:0;width:100%}\n.m3f-es-section-pane[hidden],.m3f-es-calendar-empty[hidden]{display:none!important}\n.m3f-es-section-pane #m3fEsSave{position:sticky;top:78px;z-index:5}\n.m3f-es-section-pane #m3fEsSave .m3f-es-savecard{background:#101c2a}\n.m3f-es-calendar-empty{padding:24px 18px;border:1px solid #29364a;border-radius:14px;background:#111a29;color:#b9c8db}\n@media(max-width:900px){.m3f-es-section-layout{grid-template-columns:minmax(0,1fr);gap:10px}.m3f-es-section-nav{position:static;flex-direction:row;align-items:center;flex-wrap:wrap;padding:6px}.m3f-es-section-label{display:none}.m3f-es-section-nav button{flex:1 1 120px;justify-content:center}.m3f-es-section-pane #m3fEsSave{position:static}}\n";
/* GEO ARMY · probabilities presentation · v44.00 · source snapshot 2026-12-08. No network or write calls. */
  var GA_ODDS_DATA=[["fin",0.0001,2e-7,5e-7,5e-7],["cammo",5,0.03,0.07,0.07],["dirk",5,0.03,0.07,0.07],["burdie",18.33,0.25,0.62,0.62],["durrry",18.33,0.25,0.62,0.62],["maddival",18.33,0.25,0.62,0.62],["stitchup",11.67,0.4,1,1],["fixem",11.67,0.4,1,1],["specks",11.67,0.4,1,1]];
  var gaOddsIndex=2;
  function rowsFor(items,values,index){const map=new Map();for(const it of items)if(it.variant==='base'&&!map.has(it.spiritId))map.set(it.spiritId,it);return values.map(v=>({item:map.get(v[0]),rate:v[index]})).filter(x=>x.item&&Number.isFinite(x.rate)&&x.rate>0).sort((a,b)=>a.rate-b.rate||a.item.name.localeCompare(b.item.name,'es'));}
  function renderOdds(pane){
    if(!pane)return;
    var fmt=new Intl.NumberFormat('es-ES',{maximumFractionDigits:10}),intfmt=new Intl.NumberFormat('es-ES',{maximumFractionDigits:0});
    var colors={fin:'#ffd477',cammo:'#ff9b52',dirk:'#ff9b52',burdie:'#b66aff',durrry:'#b66aff',maddival:'#b66aff',stitchup:'#60baff',fixem:'#60baff',specks:'#60baff'};
    var rare={fin:'Mítico',cammo:'Legendario',dirk:'Legendario',burdie:'Épico',durrry:'Épico',maddival:'Épico',stitchup:'Raro',fixem:'Raro',specks:'Raro'};
    var wrap=el('section',{class:'ga-odds'}), head=el('header',{class:'ga-odds-head'},el('div',{class:'ga-odds-kicker',text:'GEO ARMY / INFINITE S1 · V44.00'}),el('h2',{text:'Probabilidades'}),el('p',{text:'Encuentra los espíritus más raros según el tipo de botín. Tasas publicadas por fuentes de la comunidad.'}));
    var filter=el('div',{class:'ga-odds-filters',role:'group','aria-label':'Tipo de botín'}),list=el('div',{class:'ga-odds-list','aria-live':'polite'});
    var all=S.catalog?S.catalog.seasons.flatMap(function(season){return season.items||[]}):[];
    var known=new Set(GA_ODDS_DATA.map(function(x){return x[0]}));
    var buttons=['Cofre de espíritus','Cofre normal','Cofre raro','Entrega de suministros'].map(function(label,i){var b=el('button',{type:'button',text:label,'aria-pressed':gaOddsIndex===i+1?'true':'false'});b.addEventListener('click',function(){gaOddsIndex=i+1;buttons.forEach(function(x,n){x.setAttribute('aria-pressed',n===i?'true':'false')});update()});filter.appendChild(b);return b;});
    function artwork(it){return it.image?el('img',{src:E.assetUrl(it.image),alt:'',loading:'lazy',decoding:'async'}):el('span',{class:'ga-odds-imgless','aria-hidden':'true',text:'∞'});}
    function pct(rate){return fmt.format(rate)+' %';}
    function odds(rate){return '≈ 1 de cada '+intfmt.format(Math.round(100/rate));}
    function update(){
      var rows=rowsFor(all,GA_ODDS_DATA,gaOddsIndex), max=rows.length?rows[rows.length-1].rate:1;list.replaceChildren();
      if(!rows.length){list.appendChild(el('p',{class:'ga-odds-unknown',text:'Catálogo no disponible. Las probabilidades aparecerán cuando se carguen los espíritus correspondientes.'}));return;}
      var first=rows[0],it=first.item,hero=el('article',{class:'ga-odds-hero'},artwork(it),el('div',{},el('span',{class:'ga-odds-tag',text:'Menor probabilidad publicada'}),el('h3',{text:it.name}),el('span',{class:'ga-odds-tag',text:rare[it.spiritId]}),el('div',{class:'ga-odds-big',text:pct(first.rate)}),el('div',{class:'ga-odds-odds',text:odds(first.rate)})));hero.style.setProperty('--tone',colors[it.spiritId]);list.appendChild(hero);
      rows.slice(1).forEach(function(row,i){var it=row.item,fill=el('i',{});fill.style.width=(100*row.rate/max)+'%';var r=el('article',{class:'ga-odds-row'},el('span',{class:'ga-odds-rank',text:String(i+2)}),artwork(it),el('div',{},el('div',{class:'ga-odds-name',text:it.name}),el('span',{class:'ga-odds-tag',text:rare[it.spiritId]})),el('div',{class:'ga-odds-track','aria-hidden':'true'},fill),el('div',{class:'ga-odds-value'},el('div',{text:pct(row.rate)}),el('div',{class:'ga-odds-odds',text:odds(row.rate)})));r.style.setProperty('--tone',colors[it.spiritId]);list.appendChild(r);});
      var unknown=Array.from(new Set(all.filter(function(x){return (known.has(x.spiritId)&&x.variant!=='base')||x.spiritId==='nox';}).map(function(x){return x.name;})));if(unknown.length)list.appendChild(el('details',{class:'ga-odds-unknown'},el('summary',{text:'Variantes y espíritus sin tasa publicada ('+unknown.length+')'}),el('p',{text:unknown.join(' · ')})));
    }
    wrap.append(head,filter,el('p',{class:'ga-odds-note',text:'Orden de menor a mayor tasa. Barras relativas al valor mayor de esta lista. “1 de cada” es un equivalente aproximado, no una garantía; las tasas de cofres normales, raros y suministros se reproducen tal como las publica la fuente, sin verificación independiente por apertura.'}),list,el('p',{class:'ga-odds-source'},'Fuentes no oficiales · corte 8 dic 2026 · ',el('a',{href:'https://fortnite.gg/sprites',target:'_top',rel:'noopener noreferrer',text:'Fortnite.GG'}),' · ',el('a',{href:'https://spritechecklist.org/drop-rates/',target:'_top',rel:'noopener noreferrer',text:'Sprite Checklist'}),'. Los valores pueden variar por parche. Imágenes del catálogo GEO ARMY, sujetas al control existente.'));
    pane.replaceChildren(wrap);update();
  }
function setupSections(){
  var main=$('m3fEsMain');
  if(!main||$('m3fEsSectionNav'))return;
  var style=document.createElement('style');style.id='gaf-espiritus-sections-style';style.textContent=SECTION_CSS+(window.GAF_SPIRITS_ODDS_OWNER===true?".ga-odds{display:flex;flex-direction:column;gap:12px;color:#e9f4ff;font-family:Inter,system-ui,sans-serif;min-width:0}.ga-odds *{box-sizing:border-box}.ga-odds-head{position:relative;overflow:hidden;padding:23px 24px;background:radial-gradient(ellipse at 90% 12%,#6535a84d,transparent 58%),linear-gradient(115deg,#10263d,#16162e);border:1px solid #6176ad66;border-radius:15px}.ga-odds-head:after{content:\"∞\";position:absolute;right:15px;top:-43px;font-size:180px;font-weight:900;line-height:1;color:#a48aff17;pointer-events:none}.ga-odds-kicker{font-size:11px;color:#a3c9ff;font-weight:800;letter-spacing:.16em;text-transform:uppercase}.ga-odds-head h2{font-size:clamp(24px,4vw,39px);font-weight:950;line-height:1.1;letter-spacing:-.04em;margin:7px 0;color:#f5f8ff}.ga-odds-head p,.ga-odds-note{font-size:12px;color:#b7c8df;line-height:1.5;margin:4px 0}.ga-odds-filters{display:flex;flex-wrap:wrap;gap:7px}.ga-odds-filters button{flex:1 1 120px;min-width:0;padding:11px 8px;border:1px solid #405475;border-radius:8px;background:#142038;color:#cbdcf0;font-size:12px;font-weight:800;cursor:pointer}.ga-odds-filters button[aria-pressed=true]{background:linear-gradient(120deg,#235779,#43306e);border-color:#89baff;color:#fff}.ga-odds-filters button:focus-visible{outline:2px solid #7edbff;outline-offset:2px}.ga-odds-list{display:grid;gap:8px}.ga-odds-hero,.ga-odds-row{--tone:#8bb7ff;display:grid;align-items:center;min-width:0;background:radial-gradient(ellipse at 0% 50%,color-mix(in srgb,var(--tone) 14%,transparent),transparent 48%),linear-gradient(110deg,#151c2a,#111724);border:1px solid #344359;border-left:4px solid var(--tone);border-radius:9px}.ga-odds-hero{grid-template-columns:minmax(80px,36%) minmax(0,1fr);padding:20px;gap:16px;border-color:#d6b35e88;border-left:4px solid #ffd477;min-height:180px}.ga-odds-hero img{width:100%;max-height:200px;object-fit:contain;filter:drop-shadow(0 0 18px #b697ff45)}.ga-odds-hero h3{font-size:clamp(27px,5vw,46px);margin:6px 0 3px;font-weight:950;line-height:1}.ga-odds-tag{display:inline-block;color:var(--tone);font-size:10px;font-weight:850;text-transform:uppercase;letter-spacing:.06em;background:color-mix(in srgb,var(--tone) 13%,transparent);padding:4px 6px;border:1px solid color-mix(in srgb,var(--tone) 36%,transparent);border-radius:4px}.ga-odds-big{font-size:clamp(20px,4.6vw,44px);font-weight:950;letter-spacing:-.045em;line-height:1.14;margin-top:12px;overflow-wrap:anywhere;background:linear-gradient(90deg,#80dfff,#a9a5ff,#ffa9e3);background-clip:text;-webkit-background-clip:text;color:transparent}.ga-odds-odds{font-size:12px;color:#b8c7da;margin-top:4px}.ga-odds-row{grid-template-columns:25px 60px minmax(90px,1fr) minmax(40px,.8fr) minmax(98px,auto);gap:12px;padding:9px 14px;min-height:78px}.ga-odds-row img{width:60px;height:60px;object-fit:contain}.ga-odds-rank{font-size:12px;font-weight:800;color:#8496ae}.ga-odds-name{font-size:16px;font-weight:850;overflow-wrap:anywhere}.ga-odds-value{text-align:right;font-size:17px;font-weight:900;white-space:nowrap}.ga-odds-value .ga-odds-odds{font-weight:500;white-space:normal}.ga-odds-track{height:7px;background:#293344;border-radius:4px;overflow:hidden}.ga-odds-track i{height:100%;display:block;background:var(--tone);border-radius:4px}.ga-odds-unknown{padding:13px;border:1px solid #344359;border-radius:8px;color:#b8c7da;font-size:12px}.ga-odds-unknown summary{cursor:pointer;font-weight:800;color:#d5e2f7}.ga-odds-unknown p{line-height:1.6}.ga-odds-imgless{display:grid;place-items:center;min-height:45px;color:var(--tone);font-size:28px;font-weight:900}.ga-odds-source{font-size:11px;color:#a0b3cb;line-height:1.5}.ga-odds-source a{color:#8ddaff}@media(max-width:580px){.ga-odds-head{padding:17px}.ga-odds-hero{padding:14px;gap:9px;min-height:140px;grid-template-columns:minmax(65px,30%) minmax(0,1fr)}.ga-odds-row{grid-template-columns:16px 43px minmax(0,1fr) auto;gap:7px;padding:8px}.ga-odds-row img{width:43px;height:43px}.ga-odds-track{display:none}.ga-odds-name{font-size:13px}.ga-odds-value{font-size:14px}.ga-odds-odds{font-size:10px}.ga-odds-tag{font-size:9px}.ga-odds-big{font-size:clamp(19px,5vw,32px)}}":'');document.head.appendChild(style);
  var layout=el('div',{class:'m3f-es-section-layout'}), nav=el('div',{id:'m3fEsSectionNav',class:'m3f-es-section-nav',role:'tablist','aria-label':'Secciones de Espíritus','aria-orientation':'vertical'});
  var collection=el('div',{id:'m3fEsCollectionPane',class:'m3f-es-section-pane',role:'tabpanel','aria-labelledby':'m3fEsCollectionTab'});
  var calendar=el('div',{id:'m3fEsCalendarPane',class:'m3f-es-section-pane',role:'tabpanel','aria-labelledby':'m3fEsCalendarTab'});
  var empty=el('div',{id:'m3fEsCalendarEmpty',class:'m3f-es-calendar-empty',role:'status',text:'No hay fechas registradas para esta temporada.'});
  var tabs=[el('button',{id:'m3fEsCollectionTab',type:'button',role:'tab','aria-controls':collection.id},icon('spark'),el('span',{text:'Colección'})),el('button',{id:'m3fEsCalendarTab',type:'button',role:'tab','aria-controls':calendar.id},icon('clock'),el('span',{text:'Calendario'}))];
  var oddsPane=null;if(window.GAF_SPIRITS_ODDS_OWNER===true){oddsPane=el('div',{id:'m3fEsOddsPane',class:'m3f-es-section-pane',role:'tabpanel','aria-labelledby':'m3fEsOddsTab'});tabs.push(el('button',{id:'m3fEsOddsTab',type:'button',role:'tab','aria-controls':oddsPane.id},icon('target'),el('span',{text:'Probabilidades'})));}
  function select(i,focus){
    tabs.forEach(function(b,n){b.setAttribute('aria-selected',n===i?'true':'false');b.tabIndex=n===i?0:-1;});
    collection.hidden=i!==0;calendar.hidden=i!==1;if(oddsPane){oddsPane.hidden=i!==2;if(i===2)renderOdds(oddsPane);}
    if(i===1){empty.hidden=!$('m3fEsCal').hidden;empty.textContent=S.catalog?'No hay fechas registradas para esta temporada.':'El catálogo todavía no está disponible.';}
    if(focus)tabs[i].focus();
  }
  nav.appendChild(el('span',{class:'m3f-es-section-label','aria-hidden':'true',text:'Espíritus'}));
  tabs.forEach(function(b,i){b.addEventListener('click',function(){select(i,false);});b.addEventListener('keydown',function(e){var n=e.key==='Home'?0:e.key==='End'?tabs.length-1:/^Arrow(Up|Left)$/.test(e.key)?(i+tabs.length-1)%tabs.length:/^Arrow(Down|Right)$/.test(e.key)?(i+1)%tabs.length:null;if(n!==null){e.preventDefault();select(n,true);}});nav.appendChild(b);});
  ['m3fEsTools','m3fEsSave','m3fEsGrid','m3fEsState','m3fEsStats','m3fEsPending','m3fEsMembers'].forEach(function(id){var n=$(id);if(n)collection.appendChild(n);});
  calendar.appendChild($('m3fEsCal'));calendar.appendChild(empty);layout.appendChild(nav);layout.appendChild(collection);layout.appendChild(calendar);if(oddsPane)layout.appendChild(oddsPane);main.appendChild(layout);select(0,false);
}
  /* Aviso oficial de Epic (Fan Content Policy 1.10) en inglés: debe estar siempre en la página. Si la vista entregada no lo trae (versiones anteriores del HTML), se añade aquí. */
  function ensureEpicNotice() {
    var es = $('m3fEsLegal'); if (!es || $('m3fEsLegalEn') || !es.parentNode) return;
    var p = document.createElement('p'); p.className = 'm3f-fineprint'; p.id = 'm3fEsLegalEn'; p.lang = 'en'; p.textContent = E.EPIC_NOTICE_EN;
    es.parentNode.insertBefore(p, es.nextSibling);
  }
  function init() {
    setupSections();
    ensureEpicNotice();
    rules(); bindTools();
    $('m3fEsSeasons').addEventListener('keydown', onSeasonKeys);
    window.addEventListener('hashchange', function () {
      var want = (location.hash || '').replace('#', '');
      if (S.catalog && want !== S.seasonId && S.catalog.seasons.some(function (x) { return x.id === want; })) selectSeason(want, false);
    });
    window.addEventListener('beforeunload', function (e) { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });
    $('m3fEsGrid').addEventListener('click', openFromGrid);
    $('m3fEsCal').addEventListener('click', openFromGrid);
    $('m3fEsMembers').addEventListener('click', openFromGrid);
    S.adapter = P && P.pick ? P.pick() : null;
    startSession();
    renderChips(); load();
  }
  /* API para los módulos de ficha y de compartir (solo lectura de estado + el mismo toggle que usan las tarjetas). */
  window.GeoArmyEspiritusUI = {
    reload: load, state: S, canEdit: canEdit, editHint: editHint, toggle: applyToggle,
    wishlistEnabled: wishlistEnabled, isWished: function (id) { return wishlistEnabled() && E.isWished(S.draft, S.seasonId, id); },
    toggleWish: function (id, on) { return applyToggle(id, 'wished', on); },
    visibleItems: function () { return S.visible || []; },
    isOwned: function (id) { return E.isOwned(S.draft, S.seasonId, id); },
    isMastered: function (id) { return E.isMastered(S.draft, S.seasonId, id); },
    /* Solo lo GUARDADO (nunca el borrador) y sin datos de cuenta: lo usa «Compartir colección». */
    savedSnapshot: function () { return { catalog: S.catalog, seasonId: S.seasonId, saved: S.saved, dirty: dirty(), ready: signedIn() && S.loaded }; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

