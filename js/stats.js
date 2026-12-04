/* enfoque intenso — estadísticas: rachas, totales, distracciones */
(function () {
  'use strict';
  window.EI = window.EI || {};

  var STREAK_MIN_MS = 20 * 60 * 1000;   // sesión válida para la racha: ≥ 20 min de enfoque

  function pad(n) { return String(n).padStart(2, '0'); }

  // Clave de día en hora local: AAAA-MM-DD
  function dayKey(date) {
    var d = date instanceof Date ? date : new Date(date);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function addDays(date, n) {
    var d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() + n);
    return d;
  }

  function startOfWeek(date) {      // lunes
    var d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    var dow = (d.getDay() + 6) % 7;
    return addDays(d, -dow);
  }

  function counts(s) { return s.status !== 'abandoned' && (s.focusMs || 0) >= STREAK_MIN_MS; }

  function minutesByDay(sessions) {
    var map = {};
    sessions.forEach(function (s) {
      if (s.status === 'abandoned' && !s.focusMs) return;
      var k = dayKey(s.startedAt);
      map[k] = (map[k] || 0) + (s.focusMs || 0) / 60000;
    });
    return map;
  }

  function streaks(sessions, now) {
    var days = {};
    sessions.forEach(function (s) { if (counts(s)) days[dayKey(s.startedAt)] = true; });

    // Racha actual: si hoy aún no hay sesión, la racha sigue viva desde ayer.
    var today = new Date(now);
    var cursor = days[dayKey(today)] ? today : addDays(today, -1);
    var current = 0;
    while (days[dayKey(cursor)]) { current++; cursor = addDays(cursor, -1); }

    // Mejor racha: recorre los días ordenados.
    var keys = Object.keys(days).sort();
    var best = 0, run = 0, prev = null;
    keys.forEach(function (k) {
      var p = k.split('-');
      var d = new Date(+p[0], +p[1] - 1, +p[2]);
      if (prev && dayKey(addDays(prev, 1)) === k) run++;
      else run = 1;
      if (run > best) best = run;
      prev = d;
    });
    return { current: current, best: Math.max(best, current) };
  }

  function summary(sessions, now) {
    var nowD = new Date(now);
    var todayK = dayKey(nowD);
    var weekStart = startOfWeek(nowD).getTime();
    var todayMin = 0, weekMin = 0, totalMin = 0, todaySessions = 0;
    var reviewed = 0, goalScore = 0, distractions = 0, internal = 0, focusMsAll = 0, ratingSum = 0, rated = 0;

    sessions.forEach(function (s) {
      var m = (s.focusMs || 0) / 60000;
      var t = new Date(s.startedAt).getTime();
      totalMin += m;
      focusMsAll += s.focusMs || 0;
      if (dayKey(s.startedAt) === todayK) {
        todayMin += m;
        if (s.status !== 'abandoned') todaySessions++;
      }
      if (t >= weekStart) weekMin += m;
      if (s.goalMet) {
        reviewed++;
        goalScore += s.goalMet === 'yes' ? 1 : s.goalMet === 'partial' ? 0.5 : 0;
      }
      if (s.focusRating) { ratingSum += s.focusRating; rated++; }
      (s.distractions || []).forEach(function (d) {
        distractions++;
        if (d.kind === 'internal') internal++;
      });
    });

    var st = streaks(sessions, now);
    var hours = focusMsAll / 3600000;
    return {
      todayMin: todayMin,
      weekMin: weekMin,
      totalMin: totalMin,
      todaySessions: todaySessions,
      sessionCount: sessions.filter(function (s) { return s.status !== 'abandoned'; }).length,
      currentStreak: st.current,
      bestStreak: st.best,
      goalRate: reviewed ? goalScore / reviewed : null,
      avgRating: rated ? ratingSum / rated : null,
      distractions: distractions,
      distPerHour: hours > 0 ? distractions / hours : null,
      internalPct: distractions ? internal / distractions : null
    };
  }

  function lastNDays(sessions, n, now) {
    var map = minutesByDay(sessions);
    var out = [];
    var today = new Date(now);
    for (var i = n - 1; i >= 0; i--) {
      var d = addDays(today, -i);
      out.push({ date: d, key: dayKey(d), min: map[dayKey(d)] || 0 });
    }
    return out;
  }

  // 12 semanas completas (lunes a domingo) terminando en la semana actual.
  function heatmap(sessions, weeks, now) {
    var map = minutesByDay(sessions);
    var today = new Date(now);
    var start = addDays(startOfWeek(today), -7 * (weeks - 1));
    var out = [];
    for (var i = 0; i < weeks * 7; i++) {
      var d = addDays(start, i);
      var min = map[dayKey(d)] || 0;
      var level = min === 0 ? 0 : min < 30 ? 1 : min < 60 ? 2 : min < 120 ? 3 : 4;
      out.push({ date: d, key: dayKey(d), min: min, level: level, future: d > today });
    }
    return out;
  }

  function fmtMin(min) {
    min = Math.round(min);
    if (min < 60) return min + ' min';
    var h = Math.floor(min / 60), m = min % 60;
    return h + ' h' + (m ? ' ' + m + ' min' : '');
  }

  window.EI.stats = {
    STREAK_MIN_MS: STREAK_MIN_MS,
    dayKey: dayKey, addDays: addDays, startOfWeek: startOfWeek,
    streaks: streaks, summary: summary, lastNDays: lastNDays, heatmap: heatmap,
    minutesByDay: minutesByDay, fmtMin: fmtMin
  };
})();
