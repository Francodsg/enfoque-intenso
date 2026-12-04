/* enfoque intenso — persistencia en localStorage, export/import */
(function () {
  'use strict';
  window.EI = window.EI || {};

  var VERSION = 1;
  var PREFIX = 'ei.';
  var KEYS = ['version', 'settings', 'tasks', 'sessions', 'ritual', 'active', 'daily', 'cycle'];
  var memory = {};      // copia en memoria si localStorage falla
  var available = true;
  var errorHandler = function () {};

  function testAvailable() {
    try {
      var k = PREFIX + '__test';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  }
  available = testAvailable();

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function clone(v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); }

  function get(key, fallback) {
    if (available) {
      try {
        var raw = window.localStorage.getItem(PREFIX + key);
        if (raw === null) return clone(fallback);
        return JSON.parse(raw);
      } catch (e) {
        return clone(fallback);
      }
    }
    return key in memory ? clone(memory[key]) : clone(fallback);
  }

  function set(key, value) {
    memory[key] = clone(value);
    if (!available) return false;
    try {
      if (value === null || value === undefined) window.localStorage.removeItem(PREFIX + key);
      else window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (e) {
      errorHandler(e);
      return false;
    }
  }

  function defaultSettings() {
    return {
      theme: 'system',
      durations: {
        p25: { focus: 25, brk: 5, long: 15, every: 4 },
        p50: { focus: 50, brk: 10 },
        p90: { focus: 90, brk: 20 },
        custom: { focus: 40, brk: 8 }
      },
      sound: true,
      volume: 0.6,
      notifications: false,
      autoBreak: true,
      dailyGoalMin: 180,
      warnAfterMin: 240,
      name: 'Franco',
      lastMode: 'p50'
    };
  }

  function defaultRitual() {
    return {
      items: window.EI.content.ritual.map(function (text) {
        return { id: uid(), text: text, enabled: true };
      }),
      ifText: '',
      thenText: ''
    };
  }

  // Combina en profundidad los ajustes guardados con los valores por defecto.
  function mergeDefaults(def, saved) {
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return def;
    var out = {};
    Object.keys(def).forEach(function (k) {
      if (def[k] && typeof def[k] === 'object' && !Array.isArray(def[k])) out[k] = mergeDefaults(def[k], saved[k]);
      else out[k] = (k in saved && typeof saved[k] === typeof def[k]) ? saved[k] : def[k];
    });
    return out;
  }

  function migrate(state, fromVersion) {
    // v1 es la primera versión. Aquí se añadirían migraciones futuras:
    // if (fromVersion < 2) { ... }
    return state;
  }

  function load() {
    var version = get('version', null);
    var state = {
      settings: mergeDefaults(defaultSettings(), get('settings', null)),
      tasks: arr(get('tasks', [])),
      sessions: arr(get('sessions', [])),
      ritual: get('ritual', null),
      active: get('active', null),
      daily: obj(get('daily', {})),
      cycle: get('cycle', null) || { count: 0, date: '' }
    };
    if (!state.ritual || !Array.isArray(state.ritual.items)) state.ritual = defaultRitual();
    if (typeof state.ritual.ifText !== 'string') state.ritual.ifText = '';
    if (typeof state.ritual.thenText !== 'string') state.ritual.thenText = '';
    if (version !== null && version < VERSION) state = migrate(state, version);
    set('version', VERSION);
    return state;
  }

  function arr(v) { return Array.isArray(v) ? v : []; }
  function obj(v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }

  function save(state, keys) {
    (keys || ['settings', 'tasks', 'sessions', 'ritual', 'active', 'daily', 'cycle']).forEach(function (k) {
      set(k, state[k]);
    });
  }

  function wipe() {
    KEYS.forEach(function (k) {
      delete memory[k];
      if (available) { try { window.localStorage.removeItem(PREFIX + k); } catch (e) {} }
    });
  }

  // ---------- Export / import ----------
  function exportData(state) {
    return {
      app: 'enfoque-intenso',
      version: VERSION,
      exportedAt: new Date().toISOString(),
      settings: state.settings,
      tasks: state.tasks,
      sessions: state.sessions,
      ritual: state.ritual,
      daily: state.daily
    };
  }

  function validateImport(data) {
    if (!data || typeof data !== 'object') return 'El archivo no contiene un objeto JSON.';
    if (data.app !== 'enfoque-intenso') return 'El archivo no es un respaldo de «enfoque intenso».';
    if (!Array.isArray(data.sessions)) return 'Falta la lista de sesiones.';
    if (data.tasks !== undefined && !Array.isArray(data.tasks)) return 'La lista de tareas no es válida.';
    for (var i = 0; i < data.sessions.length; i++) {
      var s = data.sessions[i];
      if (!s || typeof s.id !== 'string' || typeof s.startedAt !== 'string' || typeof s.focusMs !== 'number') {
        return 'La sesión n.º ' + (i + 1) + ' no tiene el formato esperado.';
      }
    }
    return null;
  }

  function unionById(a, b) {
    var map = {};
    a.concat(b).forEach(function (x) { if (x && x.id) map[x.id] = x; });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  function applyImport(state, data, mode) {
    var tasks = Array.isArray(data.tasks) ? data.tasks : [];
    if (mode === 'replace') {
      state.sessions = data.sessions.slice();
      state.tasks = tasks.slice();
      state.daily = obj(data.daily);
      if (data.settings) state.settings = mergeDefaults(defaultSettings(), data.settings);
      if (data.ritual && Array.isArray(data.ritual.items)) state.ritual = data.ritual;
    } else {
      state.sessions = unionById(state.sessions, data.sessions);
      state.tasks = unionById(state.tasks, tasks);
      var d = obj(data.daily);
      Object.keys(d).forEach(function (k) { if (!state.daily[k]) state.daily[k] = d[k]; });
    }
    state.sessions.sort(function (x, y) { return x.startedAt < y.startedAt ? -1 : 1; });
    return state;
  }

  function csvCell(v) {
    if (v === null || v === undefined) return '';
    var s = String(v);
    if (/[";\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function toCSV(sessions) {
    var pad = function (n) { return String(n).padStart(2, '0'); };
    var fmtDate = function (iso) { var d = new Date(iso); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
    var fmtTime = function (iso) { if (!iso) return ''; var d = new Date(iso); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
    var mins = function (ms) { return (Math.round((ms || 0) / 6000) / 10).toString().replace('.', ','); };
    var head = ['fecha', 'inicio', 'fin', 'tarea', 'objetivo', 'modo', 'min_planificados', 'min_enfoque', 'min_pausa',
      'pausas', 'estado', 'objetivo_logrado', 'enfoque_1_5', 'dificultad', 'ritual', 'distracciones',
      'internas', 'externas', 'proximo_paso'];
    var rows = sessions.map(function (s) {
      var d = s.distractions || [];
      var internas = d.filter(function (x) { return x.kind === 'internal'; }).length;
      return [fmtDate(s.startedAt), fmtTime(s.startedAt), fmtTime(s.endedAt), s.taskTitle, s.goal, s.mode,
        s.plannedMin, mins(s.focusMs), mins(s.pausedMs), s.pauses || 0, s.status, s.goalMet || '',
        s.focusRating || '', s.difficulty || '',
        (s.ritualTotal ? s.ritualScore + '/' + s.ritualTotal : ''),
        d.length, internas, d.length - internas, s.nextStep || ''].map(csvCell).join(';');
    });
    return '﻿' + [head.join(';')].concat(rows).join('\r\n');
  }

  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
  }

  window.EI.storage = {
    VERSION: VERSION,
    isAvailable: function () { return available; },
    onError: function (fn) { errorHandler = fn; },
    uid: uid,
    get: get,
    set: set,
    load: load,
    save: save,
    wipe: wipe,
    defaultSettings: defaultSettings,
    defaultRitual: defaultRitual,
    exportData: exportData,
    validateImport: validateImport,
    applyImport: applyImport,
    toCSV: toCSV,
    download: download
  };
})();
