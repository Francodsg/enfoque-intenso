/* enfoque intenso — temporizador basado en reloj real (Date.now), no en contar ticks.
   Un "timer" es un objeto plano serializable que se guarda en localStorage. */
(function () {
  'use strict';
  window.EI = window.EI || {};

  function create(phase, durationMs, now) {
    return {
      phase: phase,             // 'focus' | 'break'
      status: 'running',        // 'running' | 'paused'
      durationMs: durationMs,
      startedAt: now,
      endsAt: now + durationMs,
      remainingMs: durationMs,
      pausedMs: 0,
      pauseStartedAt: null,
      pauses: 0
    };
  }

  function remaining(t, now) {
    if (t.status === 'paused') return t.remainingMs;
    return Math.max(0, t.endsAt - now);
  }

  function pause(t, now) {
    if (t.status !== 'running') return t;
    t.remainingMs = remaining(t, now);
    t.status = 'paused';
    t.pauseStartedAt = now;
    t.pauses += 1;
    return t;
  }

  function resume(t, now) {
    if (t.status !== 'paused') return t;
    t.pausedMs += now - t.pauseStartedAt;
    t.pauseStartedAt = null;
    t.endsAt = now + t.remainingMs;
    t.status = 'running';
    return t;
  }

  function isDone(t, now) {
    return t.status === 'running' && now >= t.endsAt;
  }

  // Tiempo activo (sin pausas) transcurrido.
  function elapsed(t, now) {
    return Math.min(t.durationMs, t.durationMs - remaining(t, now));
  }

  function totalPaused(t, now) {
    return t.pausedMs + (t.status === 'paused' && t.pauseStartedAt ? now - t.pauseStartedAt : 0);
  }

  // Momento real de fin: si terminó solo, es endsAt (aunque la pestaña estuviera dormida).
  function endTime(t, now) {
    if (t.status === 'running' && now >= t.endsAt) return t.endsAt;
    return now;
  }

  function progress(t, now) {
    return t.durationMs ? elapsed(t, now) / t.durationMs : 0;
  }

  function format(ms) {
    var total = Math.ceil(ms / 1000);
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    var mm = String(m).padStart(2, '0');
    var ss = String(s).padStart(2, '0');
    return h > 0 ? h + ':' + mm + ':' + ss : mm + ':' + ss;
  }

  window.EI.timer = {
    create: create, remaining: remaining, pause: pause, resume: resume, isDone: isDone,
    elapsed: elapsed, totalPaused: totalPaused, endTime: endTime, progress: progress, format: format
  };
})();
