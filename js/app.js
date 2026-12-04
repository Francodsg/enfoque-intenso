/* enfoque intenso — lógica principal de la interfaz */
(function () {
  'use strict';
  var EI = window.EI;
  var store = EI.storage, T = EI.timer, St = EI.stats, C = EI.content;

  var S;                       // estado completo (settings, tasks, sessions, ritual, active, daily, cycle)
  var ritualChecks = {};       // id -> true (se reinicia después de cada sesión)
  var selectedStepId = null;   // paso elegido como objetivo
  var historyLimit = 20;
  var wakeLock = null;
  var audioCtx = null;
  var lastAnnounced = '';
  var breathTimer = null;

  var MODES = [
    { id: 'p25', name: 'Pomodoro', desc: 'descanso largo cada 4' },
    { id: 'p50', name: 'Profundo', desc: 'equilibrio foco/descanso' },
    { id: 'p90', name: 'Ultradiano', desc: 'inmersión larga' },
    { id: 'custom', name: 'Personal', desc: 'definido en Ajustes' }
  ];

  // ---------- utilidades ----------
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function now() { return Date.now(); }
  function todayKey() { return St.dayKey(new Date(now())); }
  var fmtDay = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short' });
  var fmtLong = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long' });
  var fmtTime = new Intl.DateTimeFormat('es', { hour: '2-digit', minute: '2-digit' });
  function save(keys) { store.save(S, keys); }
  function clamp(v, min, max, def) {
    v = Math.round(Number(v));
    if (!isFinite(v)) return def;
    return Math.min(max, Math.max(min, v));
  }

  function toast(msg, ms) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('show'); }, ms || 3800);
  }

  function announce(msg) {
    if (msg === lastAnnounced) return;
    lastAnnounced = msg;
    $('announcer').textContent = msg;
  }

  function confirmDialog(title, text, buttons) {
    return new Promise(function (resolve) {
      var dlg = $('dlg-confirm');
      $('confirm-title').textContent = title;
      $('confirm-text').textContent = text;
      var box = $('confirm-actions');
      box.innerHTML = '';
      buttons.forEach(function (b) {
        var btn = document.createElement('button');
        btn.className = 'btn ' + (b.cls || '');
        btn.value = b.value;
        btn.textContent = b.label;
        box.appendChild(btn);
      });
      dlg.returnValue = '';
      dlg.addEventListener('close', function onClose() {
        dlg.removeEventListener('close', onClose);
        resolve(dlg.returnValue || '');
      });
      dlg.showModal();
      var cancel = box.querySelector('button');
      if (cancel) cancel.focus();
    });
  }

  // ---------- tema ----------
  function applyTheme() {
    var t = S.settings.theme;
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
  }

  // ---------- tareas ----------
  function findTaskByTitle(title) {
    var t = title.trim().toLowerCase();
    for (var i = 0; i < S.tasks.length; i++) {
      if (S.tasks[i].title.trim().toLowerCase() === t) return S.tasks[i];
    }
    return null;
  }
  function findTask(id) {
    for (var i = 0; i < S.tasks.length; i++) if (S.tasks[i].id === id) return S.tasks[i];
    return null;
  }
  function findOrCreateTask(title) {
    var t = findTaskByTitle(title);
    if (t) { t.archived = false; return t; }
    t = { id: store.uid(), title: title.trim(), createdAt: new Date(now()).toISOString(), archived: false, nextStep: '', steps: [] };
    S.tasks.push(t);
    return t;
  }

  // ---------- vistas ----------
  function showView(name) {
    document.querySelectorAll('.view').forEach(function (v) { v.hidden = v.id !== 'view-' + name; });
    document.querySelectorAll('.tab').forEach(function (b) {
      if (b.dataset.view === name) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    if (name === 'history') renderHistory();
    if (name === 'ritual') renderRitual();
    if (name === 'focus') renderSetupBits();
    if (name === 'settings') renderSettings();
    window.scrollTo(0, 0);
  }

  // ---------- ENFOCAR: preparación ----------
  function renderModes() {
    var grid = $('mode-grid');
    var d = S.settings.durations;
    grid.innerHTML = MODES.map(function (m) {
      var dur = d[m.id];
      return '<label class="mode"><input type="radio" name="mode" value="' + m.id + '"' +
        (S.settings.lastMode === m.id ? ' checked' : '') + '>' +
        '<span class="m-min">' + dur.focus + '<small style="font-size:.9rem;font-weight:600"> / ' + dur.brk + '</small></span>' +
        '<span class="m-name">' + m.name + '</span><span class="m-desc">' + m.desc + '</span></label>';
    }).join('');
    if (!grid.querySelector('input:checked')) grid.querySelector('input').checked = true;
  }

  function selectedMode() {
    var el = document.querySelector('input[name="mode"]:checked');
    return el ? el.value : 'p50';
  }

  function ritualScore() {
    var items = S.ritual.items;
    var done = items.filter(function (it) { return ritualChecks[it.id]; }).length;
    return { done: done, total: items.length };
  }

  function renderRitualSummary() {
    var r = ritualScore();
    $('ritual-summary').innerHTML = '<span>Ritual previo: <strong>' + r.done + '/' + r.total + '</strong>' +
      (r.done === r.total && r.total ? ' ✓ listo' : '') + '</span>' +
      '<button type="button" class="btn small" data-goto="ritual">' + (r.done ? 'Revisar ritual' : 'Hacer el ritual') + '</button>';
  }

  function renderTaskList() {
    var titles = S.tasks.filter(function (t) { return !t.archived; }).map(function (t) { return t.title; });
    $('task-list').innerHTML = titles.map(function (t) { return '<option value="' + esc(t) + '">'; }).join('');
  }

  function renderTaskContext() {
    var title = $('task-input').value;
    var task = title.trim() ? findTaskByTitle(title) : null;
    var hint = $('next-step-hint');
    if (task && task.nextStep) {
      hint.hidden = false;
      hint.innerHTML = '<strong>Donde lo dejaste:</strong> ' + esc(task.nextStep) +
        ' <button type="button" class="btn small" id="use-next-step">Usar como objetivo</button>';
    } else {
      hint.hidden = true;
      hint.innerHTML = '';
    }
    renderSteps(task);
  }

  function renderSteps(task) {
    var list = $('steps-list');
    if (!task || !task.steps || !task.steps.length) { list.innerHTML = ''; updateBlockSuggestion(task); return; }
    list.innerHTML = task.steps.map(function (st) {
      return '<li class="' + (st.done ? 'done' : '') + '" data-step="' + st.id + '">' +
        '<input type="checkbox" aria-label="Paso hecho: ' + esc(st.text) + '"' + (st.done ? ' checked' : '') + ' data-act="toggle">' +
        '<span>' + esc(st.text) + '</span>' +
        (st.done ? '' : '<button type="button" class="btn small" data-act="use">Objetivo</button>') +
        '<button type="button" class="icon-btn" data-act="del" aria-label="Eliminar paso: ' + esc(st.text) + '">×</button></li>';
    }).join('');
    updateBlockSuggestion(task);
  }

  function updateBlockSuggestion(task) {
    var est = Number($('estimate-input').value);
    var el = $('blocks-suggestion');
    var pending = task && task.steps ? task.steps.filter(function (s) { return !s.done; }).length : 0;
    var parts = [];
    if (est > 0) {
      var d = S.settings.durations;
      parts.push('Con ' + est + ' min estimados: ≈ ' +
        Math.ceil(est / d.p25.focus) + ' bloques de ' + d.p25.focus + ' min, ' +
        Math.ceil(est / d.p50.focus) + ' de ' + d.p50.focus + ' o ' +
        Math.ceil(est / d.p90.focus) + ' de ' + d.p90.focus + '.');
    }
    if (pending) parts.push('Pasos pendientes: ' + pending + '. Elige uno como objetivo de este bloque.');
    el.textContent = parts.join(' ');
  }

  function renderYesterdayNote() {
    var el = $('yesterday-note');
    var keys = Object.keys(S.daily).filter(function (k) { return k < todayKey() && S.daily[k].tomorrowNote; }).sort();
    if (!keys.length) { el.hidden = true; return; }
    var k = keys[keys.length - 1];
    el.hidden = false;
    el.innerHTML = '<strong>Tu primer paso según el último cierre:</strong> ' + esc(S.daily[k].tomorrowNote);
  }

  function renderTipOfDay() {
    var d = new Date(now());
    var idx = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000) % C.tips.length;
    var t = C.tips[idx];
    $('tip-of-day').innerHTML = '<strong>' + esc(t.title) + '.</strong> ' + esc(t.action);
  }

  function renderToday() {
    var sum = St.summary(S.sessions, now());
    var goal = S.settings.dailyGoalMin;
    $('today-min').textContent = Math.round(sum.todayMin);
    $('today-streak').textContent = sum.currentStreak;
    $('today-sessions').textContent = sum.todaySessions;
    $('today-goalbar').style.width = Math.min(100, (sum.todayMin / goal) * 100) + '%';
    $('today-goal-text').textContent = sum.todayMin >= goal
      ? '¡Meta diaria cumplida (' + St.fmtMin(goal) + ')! Lo que sigue es extra: cuida tu energía.'
      : 'Meta diaria: ' + St.fmtMin(sum.todayMin) + ' de ' + St.fmtMin(goal) + '.';
  }

  function renderGreeting() {
    var h = new Date(now()).getHours();
    var saludo = h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
    var name = (S.settings.name || '').trim();
    $('greeting').textContent = saludo + (name ? ', ' + name : '') + '. Una sola tarea, enfoque total.';
  }

  function renderSetupBits() {
    renderTaskList();
    renderModes();
    renderRitualSummary();
    renderTaskContext();
    renderYesterdayNote();
    renderTipOfDay();
    renderToday();
    renderGreeting();
  }

  // ---------- ENFOCAR: sesión ----------
  function startFocus() {
    var title = $('task-input').value.trim();
    var goal = $('goal-input').value.trim();
    var ok = true;
    $('task-input').removeAttribute('aria-invalid');
    $('goal-input').removeAttribute('aria-invalid');
    $('goal-error').hidden = true;
    if (!title) {
      $('task-input').setAttribute('aria-invalid', 'true');
      ok = false;
    }
    if (!goal) {
      $('goal-input').setAttribute('aria-invalid', 'true');
      $('goal-error').hidden = false;
      ok = false;
    }
    if (!ok) {
      $('goal-error').textContent = !title && !goal ? 'Escribe la tarea y qué vas a lograr en esta sesión.'
        : !title ? 'Escribe en qué tarea vas a trabajar.' : 'Escribe qué vas a lograr en esta sesión.';
      $('goal-error').hidden = false;
      (title ? $('goal-input') : $('task-input')).focus();
      return;
    }

    unlockAudio();
    var task = findOrCreateTask(title);
    var mode = selectedMode();
    var dur = S.settings.durations[mode];
    var t = now();
    if (S.cycle.date !== todayKey()) S.cycle = { count: 0, date: todayKey() };
    var r = ritualScore();
    var ifThen = S.ritual.ifText || S.ritual.thenText
      ? 'Si ' + (S.ritual.ifText || '…') + ', entonces ' + (S.ritual.thenText || '…') : '';

    S.settings.lastMode = mode;
    S.active = {
      timer: T.create('focus', dur.focus * 60000, t),
      draft: {
        id: store.uid(),
        taskId: task.id,
        taskTitle: task.title,
        goal: goal,
        mode: mode,
        plannedMin: dur.focus,
        startedAt: new Date(t).toISOString(),
        ritualScore: r.done,
        ritualTotal: r.total,
        ifThen: ifThen,
        stepId: selectedStepId,
        distractions: []
      },
      awaitingReview: false
    };
    save();

    var sum = St.summary(S.sessions, t);
    if (sum.todayMin >= S.settings.warnAfterMin) {
      toast('Llevas ' + St.fmtMin(sum.todayMin) + ' de enfoque hoy. Más allá de ~4 h el rendimiento suele caer: ¿quizá es momento de parar?', 6000);
    }
    requestWakeLock();
    renderSession();
    announce('Sesión de enfoque iniciada: ' + dur.focus + ' minutos.');
    $('pause-btn').focus();
  }

  function togglePause() {
    var a = S.active;
    if (!a) return;
    if (a.awaitingReview) { openReview(); return; }
    var t = now();
    if (a.timer.status === 'running') { T.pause(a.timer, t); announce('En pausa.'); }
    else { unlockAudio(); T.resume(a.timer, t); announce(a.timer.phase === 'break' ? 'Descanso en marcha.' : 'Enfoque reanudado.'); }
    save(['active']);
    renderSession();
  }

  function endFocus(reason) {
    var a = S.active;
    if (!a || a.timer.phase !== 'focus' || a.awaitingReview) return;
    var t = now();
    var tm = a.timer;
    var focusMs = T.elapsed(tm, t);
    a.endedAt = T.endTime(tm, t);
    a.focusMs = focusMs;
    a.pausedMs = T.totalPaused(tm, t);
    a.pauses = tm.pauses;
    a.status = reason === 'natural' || focusMs >= tm.durationMs * 0.8 ? 'completed' : 'partial';
    a.awaitingReview = true;
    save(['active']);
    if (reason === 'natural') alertEnd('¡Bloque terminado!', 'Buen trabajo. Cierra la sesión y descansa.');
    renderSession();
    openReview();
  }

  function abandon() {
    var a = S.active;
    if (!a || a.timer.phase !== 'focus') return;
    confirmDialog('¿Abandonar la sesión?', 'Se guardará como abandonada y no contará para tu racha. Los pensamientos aparcados se conservan.', [
      { value: '', label: 'Seguir enfocado', cls: 'primary' },
      { value: 'yes', label: 'Abandonar', cls: 'danger' }
    ]).then(function (v) {
      if (v !== 'yes' || !S.active) return;
      var t = now();
      var tm = S.active.timer, d = S.active.draft;
      S.sessions.push({
        id: d.id, taskId: d.taskId, taskTitle: d.taskTitle, goal: d.goal, mode: d.mode, plannedMin: d.plannedMin,
        startedAt: d.startedAt, endedAt: new Date(t).toISOString(),
        focusMs: T.elapsed(tm, t), pausedMs: T.totalPaused(tm, t), pauses: tm.pauses,
        status: 'abandoned', goalMet: null, focusRating: null, difficulty: null,
        ritualScore: d.ritualScore, ritualTotal: d.ritualTotal, ifThen: d.ifThen, nextStep: '',
        distractions: d.distractions
      });
      S.active = null;
      ritualChecks = {};
      save();
      releaseWakeLock();
      prefillAfterSession(d.taskTitle);
      renderAll();
      announce('Sesión abandonada.');
      toast('Sesión abandonada. Vuelve cuando estés listo.');
    });
  }

  function openReview() {
    var a = S.active;
    if (!a || !a.awaitingReview) return;
    var d = a.draft;
    var form = $('review-form');
    form.reset();
    $('review-summary').textContent = (a.status === 'completed' ? 'Bloque completo' : 'Bloque parcial') + ': ' +
      St.fmtMin(a.focusMs / 60000) + ' de enfoque' + (a.pauses ? ' · ' + a.pauses + ' pausa(s)' : '') +
      ' · ' + d.distractions.length + ' pensamiento(s) aparcado(s).';
    $('review-goal').textContent = '«' + d.goal + '»';
    var task = findTask(d.taskId);
    $('next-step').value = '';
    $('next-step').placeholder = task && task.nextStep ? 'Antes: ' + task.nextStep : 'Ej.: retomar en el párrafo 3, falta el ejemplo de la encuesta';
    var list = $('review-dist-list');
    $('review-dist').hidden = !d.distractions.length;
    list.innerHTML = d.distractions.map(function (x) {
      return '<li><span>' + esc(x.text) + (x.when ? ' <em class="help">(' + esc(x.when) + ')</em>' : '') + '</span>' +
        '<label class="sr-only" for="rd-' + x.id + '">Qué hacer con: ' + esc(x.text) + '</label>' +
        '<select id="rd-' + x.id + '" data-dist="' + x.id + '">' +
        '<option value="keep">Dejar pendiente</option>' +
        '<option value="task">Convertir en tarea</option>' +
        '<option value="done">Ya está / descartar</option></select></li>';
    }).join('');
    var defBtn = S.settings.autoBreak ? $('review-break') : $('review-nobreak');
    if (!$('dlg-review').open) $('dlg-review').showModal();
    defBtn.focus();
  }

  function finalizeSession(wantBreak) {
    var a = S.active;
    if (!a || !a.awaitingReview) return;
    var d = a.draft;
    var form = $('review-form');
    var goalMet = form.elements.goalMet.value || 'yes';
    var rating = Number(form.elements.focusRating.value) || 3;
    var difficulty = form.elements.difficulty.value || 'right';
    var nextStep = $('next-step').value.trim();

    d.distractions.forEach(function (x) {
      var sel = document.querySelector('select[data-dist="' + x.id + '"]');
      var act = sel ? sel.value : 'keep';
      if (act === 'done') x.resolved = true;
      if (act === 'task') { x.resolved = true; x.convertedToTask = true; findOrCreateTask(x.text); }
    });

    S.sessions.push({
      id: d.id, taskId: d.taskId, taskTitle: d.taskTitle, goal: d.goal, mode: d.mode, plannedMin: d.plannedMin,
      startedAt: d.startedAt, endedAt: new Date(a.endedAt).toISOString(),
      focusMs: a.focusMs, pausedMs: a.pausedMs, pauses: a.pauses,
      status: a.status, goalMet: goalMet, focusRating: rating, difficulty: difficulty,
      ritualScore: d.ritualScore, ritualTotal: d.ritualTotal, ifThen: d.ifThen, nextStep: nextStep,
      distractions: d.distractions
    });

    var task = findTask(d.taskId);
    if (task) {
      if (nextStep) task.nextStep = nextStep;
      if (goalMet === 'yes' && d.stepId) {
        task.steps.forEach(function (s) { if (s.id === d.stepId) s.done = true; });
      }
    }
    selectedStepId = null;
    ritualChecks = {};
    if (S.cycle.date !== todayKey()) S.cycle = { count: 0, date: todayKey() };
    if (a.status === 'completed') S.cycle.count += 1;

    var p25 = S.settings.durations.p25;
    if (wantBreak) {
      var isLong = d.mode === 'p25' && a.status === 'completed' && S.cycle.count > 0 && S.cycle.count % p25.every === 0;
      var brkMin = isLong ? p25.long : S.settings.durations[d.mode].brk;
      var bt = T.create('break', brkMin * 60000, now());
      if (!S.settings.autoBreak) T.pause(bt, now());
      bt.pauses = 0;
      S.active = { timer: bt, breakFor: { taskTitle: d.taskTitle, mode: d.mode }, isLong: isLong };
      announce((isLong ? 'Descanso largo' : 'Descanso') + ' de ' + brkMin + ' minutos.');
    } else {
      S.active = null;
      releaseWakeLock();
    }
    save();
    prefillAfterSession(d.taskTitle);
    renderAll();

    var sum = St.summary(S.sessions, now());
    if (sum.todayMin >= S.settings.warnAfterMin) {
      toast('Hoy suman ' + St.fmtMin(sum.todayMin) + ' de enfoque. Considera cerrar la jornada.', 6000);
    } else {
      toast('Sesión guardada: ' + St.fmtMin(a.focusMs / 60000) + ' de enfoque profundo.');
    }
  }

  function endBreak(natural) {
    var a = S.active;
    if (!a || a.timer.phase !== 'break') return;
    var title = a.breakFor ? a.breakFor.taskTitle : '';
    S.active = null;
    save(['active']);
    releaseWakeLock();
    if (natural) alertEnd('Descanso terminado', '¿Listo para otro bloque?');
    prefillAfterSession(title);
    renderAll();
    announce('Descanso terminado.');
    $('goal-input').focus();
  }

  function prefillAfterSession(taskTitle) {
    $('task-input').value = taskTitle || '';
    $('goal-input').value = '';
    $('goal-error').hidden = true;
  }

  function addDistraction(text, kind, when) {
    var a = S.active;
    if (!a || !a.draft) return;
    a.draft.distractions.push({
      id: store.uid(), at: new Date(now()).toISOString(), text: text, kind: kind, when: when, resolved: false
    });
    save(['active']);
    renderDistractions();
  }

  function openDistractionForm() {
    var a = S.active;
    if (!a || !a.draft || a.awaitingReview) return;
    $('dist-form').hidden = false;
    $('dist-btn').setAttribute('aria-expanded', 'true');
    $('dist-text').focus();
  }
  function closeDistractionForm() {
    $('dist-form').hidden = true;
    $('dist-btn').setAttribute('aria-expanded', 'false');
  }

  function renderDistractions() {
    var a = S.active;
    var list = a && a.draft ? a.draft.distractions : [];
    $('dist-count').textContent = list.length + (list.length === 1 ? ' aparcado' : ' aparcados');
    $('dist-list').innerHTML = list.slice().reverse().map(function (x) {
      return '<li><span class="k">' + (x.kind === 'internal' ? 'Interna' : 'Externa') + '</span><span class="t">' + esc(x.text) +
        (x.when ? ' <em class="help">· ' + esc(x.when) + '</em>' : '') + '</span></li>';
    }).join('');
  }

  function renderSession() {
    var a = S.active;
    var inSession = !!a;
    $('setup').hidden = inSession;
    $('session').hidden = !inSession;
    document.body.classList.toggle('in-session', inSession);
    if (!inSession) {
      document.body.classList.remove('phase-break', 'paused');
      document.title = 'enfoque intenso';
      return;
    }
    var isBreak = a.timer.phase === 'break';
    document.body.classList.toggle('phase-break', isBreak);
    document.body.classList.toggle('paused', a.timer.status === 'paused' && !a.awaitingReview);

    $('phase-label').textContent = isBreak ? (a.isLong ? 'Descanso largo' : 'Descanso') : a.awaitingReview ? 'Bloque terminado' : 'Enfoque';
    $('session-task').textContent = isBreak ? (a.breakFor ? 'Siguiente: ' + a.breakFor.taskTitle : '') : a.draft.taskTitle;
    $('session-goal').textContent = isBreak ? 'Levántate y desconecta un momento.' : a.draft.goal;

    var pb = $('pause-btn');
    if (a.awaitingReview) pb.textContent = 'Completar cierre';
    else if (a.timer.status === 'paused') pb.textContent = isBreak && a.timer.pauses === 0 ? 'Iniciar descanso' : 'Reanudar';
    else pb.textContent = 'Pausar';

    $('finish-btn').hidden = isBreak || a.awaitingReview;
    $('abandon-btn').hidden = isBreak || a.awaitingReview;
    $('skip-break-btn').hidden = !isBreak;
    $('distractions').hidden = isBreak;
    $('break-card').hidden = !isBreak;
    if (isBreak) {
      $('break-tips').innerHTML = C.breakIdeas.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    } else {
      renderDistractions();
    }
    renderCycle();
    renderTimer();
  }

  function renderCycle() {
    var a = S.active;
    var el = $('cycle');
    var mode = a.draft ? a.draft.mode : a.breakFor && a.breakFor.mode;
    if (mode !== 'p25') { el.innerHTML = ''; return; }
    var every = S.settings.durations.p25.every;
    var done = S.cycle.date === todayKey() ? S.cycle.count % every : 0;
    if (a.isLong) done = every;
    var html = '';
    for (var i = 0; i < every; i++) html += '<i class="' + (i < done ? 'on' : '') + '"></i>';
    el.innerHTML = html;
    el.setAttribute('aria-label', 'Bloque ' + Math.min(done + (a.draft ? 1 : 0), every) + ' de ' + every + ' del ciclo Pomodoro');
  }

  function renderTimer() {
    var a = S.active;
    if (!a) return;
    var t = now();
    var tm = a.timer;
    var rem = a.awaitingReview ? 0 : T.remaining(tm, t);
    var prog = a.awaitingReview ? 1 : T.progress(tm, t);
    var txt = T.format(rem);
    $('time').textContent = txt;
    $('ring-fg').style.strokeDashoffset = String(Math.round(prog * 1000));
    var sub;
    if (a.awaitingReview) sub = 'Completa el cierre';
    else if (tm.status === 'paused') sub = tm.phase === 'break' && tm.pauses === 0 ? 'Pulsa para empezar' : 'En pausa';
    else sub = 'termina a las ' + fmtTime.format(new Date(tm.endsAt));
    $('time-sub').textContent = sub;
    var label = tm.phase === 'break' ? 'Descanso' : 'Foco';
    document.title = a.awaitingReview ? '✓ Bloque terminado — enfoque intenso'
      : txt + ' · ' + label + (tm.status === 'paused' ? ' (pausa)' : '') + ' — enfoque intenso';
  }

  function tick() {
    var a = S.active;
    if (!a || a.awaitingReview) return;
    if (T.isDone(a.timer, now())) {
      if (a.timer.phase === 'focus') endFocus('natural');
      else endBreak(true);
      return;
    }
    if (!document.hidden) renderTimer();
    else {
      // En segundo plano solo actualizamos el título (más barato).
      var tm = a.timer;
      document.title = T.format(T.remaining(tm, now())) + ' · ' + (tm.phase === 'break' ? 'Descanso' : 'Foco') + ' — enfoque intenso';
    }
  }

  // ---------- avisos: sonido, vibración, notificación ----------
  function unlockAudio() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) { audioCtx = null; }
  }

  function chime() {
    if (!S.settings.sound) return;
    unlockAudio();
    if (!audioCtx) return;
    try {
      var vol = Math.max(0, Math.min(1, S.settings.volume));
      var t0 = audioCtx.currentTime + 0.02;
      [659.25, 830.61, 987.77].forEach(function (f, i) {
        var o = audioCtx.createOscillator();
        var g = audioCtx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        var st = t0 + i * 0.22;
        g.gain.setValueAtTime(0.0001, st);
        g.gain.exponentialRampToValueAtTime(0.25 * vol + 0.0001, st + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 1.1);
        o.connect(g).connect(audioCtx.destination);
        o.start(st);
        o.stop(st + 1.2);
      });
    } catch (e) {}
  }

  function alertEnd(title, body) {
    chime();
    try {
      var ua = navigator.userActivation;
      if (navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate([200, 100, 200]);
    } catch (e) {}
    try {
      if (S.settings.notifications && 'Notification' in window && Notification.permission === 'granted' && document.hidden) {
        new Notification(title, { body: body, icon: 'favicon.svg' });
      }
    } catch (e) {}
  }

  function requestWakeLock() {
    try {
      if ('wakeLock' in navigator && !wakeLock && document.visibilityState === 'visible') {
        navigator.wakeLock.request('screen').then(function (l) {
          wakeLock = l;
          l.addEventListener('release', function () { wakeLock = null; });
        }).catch(function () {});
      }
    } catch (e) {}
  }
  function releaseWakeLock() {
    try { if (wakeLock) wakeLock.release(); } catch (e) {}
    wakeLock = null;
  }

  function toggleFullscreen() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {});
    } catch (e) {}
  }

  // ---------- cierre de jornada ----------
  function openShutdown() {
    var sum = St.summary(S.sessions, now());
    var tk = todayKey();
    var todays = S.sessions.filter(function (s) { return St.dayKey(s.startedAt) === tk; });
    var goals = todays.filter(function (s) { return s.goalMet === 'yes'; }).length;
    $('shutdown-summary').innerHTML = '<p><strong>' + esc(fmtLong.format(new Date(now()))) + '</strong></p>' +
      '<p>' + St.fmtMin(sum.todayMin) + ' de enfoque profundo en ' + sum.todaySessions + ' sesión(es). ' +
      goals + ' objetivo(s) cumplido(s). Racha: ' + sum.currentStreak + ' día(s).</p>';
    var pending = [];
    todays.forEach(function (s) {
      (s.distractions || []).forEach(function (d) { if (!d.resolved) pending.push(d); });
    });
    $('shutdown-pending').innerHTML = pending.length
      ? '<h3>Pensamientos aparcados hoy</h3><p class="help">Revísalos: agéndalos o suéltalos antes de cerrar.</p><ul>' +
        pending.map(function (d) { return '<li>' + esc(d.text) + (d.when ? ' <em class="help">(' + esc(d.when) + ')</em>' : '') + '</li>'; }).join('') + '</ul>'
      : '';
    $('tomorrow-note').value = (S.daily[tk] && S.daily[tk].tomorrowNote) || '';
    $('dlg-shutdown').returnValue = '';
    $('dlg-shutdown').showModal();
  }

  // ---------- RITUAL ----------
  function renderRitual() {
    var items = S.ritual.items;
    $('ritual-list').innerHTML = items.map(function (it) {
      return '<li><label><input type="checkbox" data-rit="' + it.id + '"' + (ritualChecks[it.id] ? ' checked' : '') + '>' +
        '<span>' + esc(it.text) + '</span></label>' +
        '<button type="button" class="icon-btn" data-rit-del="' + it.id + '" aria-label="Quitar: ' + esc(it.text) + '">×</button></li>';
    }).join('');
    var r = ritualScore();
    $('ritual-score').textContent = r.done + '/' + r.total;
    $('if-input').value = S.ritual.ifText;
    $('then-input').value = S.ritual.thenText;
  }

  function toggleBreath() {
    var btn = $('breath-btn'), circle = $('breath-circle'), text = $('breath-text');
    if (breathTimer) {
      clearInterval(breathTimer);
      breathTimer = null;
      circle.classList.remove('in');
      text.textContent = 'Listo cuando quieras';
      btn.textContent = 'Empezar respiración';
      return;
    }
    var left = 60, phaseIn = true;
    btn.textContent = 'Detener';
    var step = function () {
      circle.classList.toggle('in', phaseIn);
      text.textContent = (phaseIn ? 'Inhala…' : 'Exhala…') + ' (' + left + ' s)';
    };
    step();
    breathTimer = setInterval(function () {
      left -= 4;
      phaseIn = !phaseIn;
      if (left <= 0) {
        clearInterval(breathTimer);
        breathTimer = null;
        circle.classList.remove('in');
        text.textContent = 'Hecho. Vamos a por ello.';
        btn.textContent = 'Repetir respiración';
        var breathItem = S.ritual.items.filter(function (it) { return /respiraci/i.test(it.text); })[0];
        if (breathItem) { ritualChecks[breathItem.id] = true; renderRitual(); }
        return;
      }
      step();
    }, 4000);
  }

  // ---------- HISTORIAL ----------
  function renderHistory() {
    var t = now();
    var sum = St.summary(S.sessions, t);
    var pct = function (v) { return v == null ? '—' : Math.round(v * 100) + ' %'; };
    var cards = [
      [St.fmtMin(sum.todayMin), 'Hoy'],
      [St.fmtMin(sum.weekMin), 'Esta semana'],
      [St.fmtMin(sum.totalMin), 'Total de enfoque'],
      [sum.currentStreak + ' d', 'Racha actual (mejor: ' + sum.bestStreak + ' d)'],
      [String(sum.sessionCount), 'Sesiones'],
      [pct(sum.goalRate), 'Objetivos logrados'],
      [sum.distPerHour == null ? '—' : sum.distPerHour.toFixed(1).replace('.', ','), 'Distracciones por hora'],
      [pct(sum.internalPct), 'Distracciones internas']
    ];
    $('stat-grid').innerHTML = cards.map(function (c) {
      return '<div class="stat"><div class="v">' + esc(c[0]) + '</div><div class="l">' + esc(c[1]) + '</div></div>';
    }).join('');

    // Mapa de calor
    var cells = St.heatmap(S.sessions, 12, t);
    $('heatmap').innerHTML = cells.map(function (c) {
      var label = fmtDay.format(c.date) + ': ' + (c.min ? St.fmtMin(c.min) : 'sin enfoque');
      return '<i class="l' + c.level + (c.future ? ' future' : '') + '" title="' + esc(label) + '"></i>';
    }).join('');

    renderBars(St.lastNDays(S.sessions, 14, t));
    renderSessionFilter();
    renderSessionList();
  }

  function renderBars(days) {
    var goal = S.settings.dailyGoalMin;
    var max = Math.max(goal, 1, Math.max.apply(null, days.map(function (d) { return d.min; })));
    var W = 320, H = 150, pad = 18, bw = (W - 8) / days.length;
    var y = function (m) { return H - pad - (m / max) * (H - pad - 8); };
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Minutos de enfoque de los últimos 14 días">';
    svg += '<line class="goal-line" x1="0" x2="' + W + '" y1="' + y(goal) + '" y2="' + y(goal) + '"></line>';
    days.forEach(function (d, i) {
      var x = 4 + i * bw + 3;
      var h = Math.max(0, (H - pad) - y(d.min));
      svg += '<rect class="bar' + (d.min >= goal ? ' goal-met' : '') + '" x="' + x.toFixed(1) + '" y="' + y(d.min).toFixed(1) +
        '" width="' + (bw - 6).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2"><title>' +
        esc(fmtDay.format(d.date) + ': ' + St.fmtMin(d.min)) + '</title></rect>';
      svg += '<text class="axis" x="' + (x + (bw - 6) / 2).toFixed(1) + '" y="' + (H - 4) + '" text-anchor="middle">' + d.date.getDate() + '</text>';
    });
    svg += '</svg>';
    $('bars').innerHTML = svg + '<p class="help">Línea punteada: meta diaria (' + St.fmtMin(goal) + '). Verde: meta cumplida.</p>';
  }

  function renderSessionFilter() {
    var sel = $('filter-task');
    var cur = sel.value;
    var titles = {};
    S.sessions.forEach(function (s) { titles[s.taskTitle] = true; });
    sel.innerHTML = '<option value="">Todas las tareas</option>' + Object.keys(titles).sort().map(function (t) {
      return '<option value="' + esc(t) + '"' + (t === cur ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('');
  }

  function renderSessionList() {
    var filter = $('filter-task').value;
    var list = S.sessions.filter(function (s) { return !filter || s.taskTitle === filter; })
      .slice().sort(function (a, b) { return a.startedAt < b.startedAt ? 1 : -1; });
    var shown = list.slice(0, historyLimit);
    var statusTxt = { completed: ['Completa', 'ok'], partial: ['Parcial', ''], abandoned: ['Abandonada', 'bad'] };
    var goalTxt = { yes: 'Objetivo logrado', partial: 'Objetivo en parte', no: 'Objetivo no logrado' };
    var diffTxt = { easy: 'muy fácil', right: 'justa', hard: 'muy difícil' };
    $('session-list').innerHTML = shown.length ? shown.map(function (s) {
      var st = statusTxt[s.status] || [s.status, ''];
      var dist = s.distractions || [];
      var date = new Date(s.startedAt);
      return '<li><div class="s-top"><span class="s-goal">' + esc(s.goal) + '</span>' +
        '<span class="pill ' + st[1] + '">' + st[0] + '</span></div>' +
        '<div class="s-meta">' + esc(s.taskTitle) + ' · ' + esc(fmtDay.format(date)) + ' ' + fmtTime.format(date) +
        ' · ' + St.fmtMin((s.focusMs || 0) / 60000) + ' de ' + s.plannedMin + ' min' +
        (s.goalMet ? ' · ' + goalTxt[s.goalMet] : '') + '</div>' +
        '<details><summary>Detalles</summary>' +
        (s.focusRating ? '<p>Enfoque: ' + s.focusRating + '/5 · Dificultad: ' + (diffTxt[s.difficulty] || '—') + '</p>' : '') +
        '<p>Ritual: ' + (s.ritualTotal ? s.ritualScore + '/' + s.ritualTotal : '—') + ' · Pausas: ' + (s.pauses || 0) + '</p>' +
        (s.ifThen ? '<p>Plan: ' + esc(s.ifThen) + '</p>' : '') +
        (s.nextStep ? '<p>Próximo paso: ' + esc(s.nextStep) + '</p>' : '') +
        (dist.length ? '<p>Distracciones (' + dist.length + '):</p><ul>' + dist.map(function (d) {
          return '<li>' + (d.kind === 'internal' ? 'Interna' : 'Externa') + ': ' + esc(d.text) + '</li>';
        }).join('') + '</ul>' : '<p>Sin distracciones registradas.</p>') +
        '<button type="button" class="btn small danger" data-del-session="' + s.id + '">Borrar sesión</button>' +
        '</details></li>';
    }).join('') : '<li class="empty">Aún no hay sesiones. Tu primer bloque te espera en «Enfocar».</li>';
    $('more-sessions').hidden = list.length <= historyLimit;
  }

  // ---------- CONSEJOS ----------
  function renderTips() {
    $('tips').innerHTML = C.tips.map(function (t) {
      return '<article class="card tip"><span class="tag">' + esc(t.tag) + '</span>' +
        '<h3>' + esc(t.title) + '</h3><p>' + esc(t.text) + '</p>' +
        '<p class="do"><strong>Haz esto:</strong> ' + esc(t.action) + '</p>' +
        (t.caveat ? '<p class="caveat">' + esc(t.caveat) + '</p>' : '') +
        '<p class="src">Fuente: ' + esc(t.source) + '</p></article>';
    }).join('');
  }

  // ---------- AJUSTES ----------
  function renderSettings() {
    var s = S.settings;
    $('set-name').value = s.name;
    $('set-theme').value = s.theme;
    ['p25', 'p50', 'p90', 'custom'].forEach(function (m) {
      $('d-' + m + '-focus').value = s.durations[m].focus;
      $('d-' + m + '-brk').value = s.durations[m].brk;
    });
    $('d-p25-long').value = s.durations.p25.long;
    $('d-p25-every').value = s.durations.p25.every;
    $('set-sound').checked = s.sound;
    $('set-volume').value = s.volume;
    $('set-notif').checked = s.notifications;
    $('set-autobreak').checked = s.autoBreak;
    $('set-goal').value = s.dailyGoalMin;
    $('set-warn').value = s.warnAfterMin;
    renderNotifHelp();
  }

  function renderNotifHelp() {
    var el = $('notif-help');
    if (!('Notification' in window)) { el.textContent = 'Este navegador no admite notificaciones.'; return; }
    var p = Notification.permission;
    el.textContent = p === 'granted' ? 'Permiso concedido. Avisaremos si la pestaña está en segundo plano.'
      : p === 'denied' ? 'El navegador bloqueó las notificaciones para esta página (en file:// suele ocurrir). El sonido y el título de la pestaña siguen avisando.'
        : 'Al activarlo, el navegador te pedirá permiso.';
  }

  function readSettings() {
    var s = S.settings;
    s.name = $('set-name').value.trim().slice(0, 40);
    s.theme = $('set-theme').value;
    ['p25', 'p50', 'p90', 'custom'].forEach(function (m) {
      s.durations[m].focus = clamp($('d-' + m + '-focus').value, 1, 180, s.durations[m].focus);
      s.durations[m].brk = clamp($('d-' + m + '-brk').value, 1, 60, s.durations[m].brk);
    });
    s.durations.p25.long = clamp($('d-p25-long').value, 1, 60, s.durations.p25.long);
    s.durations.p25.every = clamp($('d-p25-every').value, 2, 8, s.durations.p25.every);
    s.sound = $('set-sound').checked;
    s.volume = Number($('set-volume').value);
    s.autoBreak = $('set-autobreak').checked;
    s.dailyGoalMin = clamp($('set-goal').value, 10, 720, s.dailyGoalMin);
    s.warnAfterMin = clamp($('set-warn').value, 30, 900, s.warnAfterMin);
  }

  // ---------- render general ----------
  function renderAll() {
    renderSetupBits();
    renderSession();
    if (!$('view-history').hidden) renderHistory();
    if (!$('view-ritual').hidden) renderRitual();
  }

  // ---------- eventos ----------
  function bind() {
    document.querySelectorAll('.tab').forEach(function (b) {
      b.addEventListener('click', function () { showView(b.dataset.view); });
    });
    document.addEventListener('click', function (e) {
      var g = e.target.closest('[data-goto]');
      if (g) showView(g.dataset.goto);
    });

    // Preparación
    $('setup-form').addEventListener('submit', function (e) { e.preventDefault(); startFocus(); });
    $('task-input').addEventListener('input', function () { selectedStepId = null; renderTaskContext(); });
    $('goal-input').addEventListener('input', function () {
      $('goal-input').removeAttribute('aria-invalid');
      $('goal-error').hidden = true;
    });
    $('next-step-hint').addEventListener('click', function (e) {
      if (e.target.id !== 'use-next-step') return;
      var task = findTaskByTitle($('task-input').value);
      if (task) { $('goal-input').value = task.nextStep; $('goal-error').hidden = true; $('goal-input').focus(); }
    });
    $('mode-grid').addEventListener('change', function () { S.settings.lastMode = selectedMode(); save(['settings']); });
    $('estimate-input').addEventListener('input', function () { updateBlockSuggestion(findTaskByTitle($('task-input').value)); });
    $('save-steps').addEventListener('click', function () {
      var title = $('task-input').value.trim();
      if (!title) { toast('Primero escribe el nombre de la tarea.'); $('task-input').focus(); return; }
      var lines = $('steps-input').value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
      if (!lines.length) { toast('Escribe al menos un paso (uno por línea).'); $('steps-input').focus(); return; }
      var task = findOrCreateTask(title);
      lines.forEach(function (l) { task.steps.push({ id: store.uid(), text: l.slice(0, 160), done: false }); });
      $('steps-input').value = '';
      save(['tasks']);
      renderTaskList();
      renderSteps(task);
      toast(lines.length + ' paso(s) guardado(s).');
    });
    $('steps-list').addEventListener('click', function (e) {
      var li = e.target.closest('li[data-step]');
      if (!li) return;
      var task = findTaskByTitle($('task-input').value);
      if (!task) return;
      var id = li.dataset.step;
      var act = e.target.dataset.act;
      var step = task.steps.filter(function (s) { return s.id === id; })[0];
      if (!step) return;
      if (act === 'use') {
        $('goal-input').value = step.text;
        selectedStepId = id;
        $('goal-error').hidden = true;
        $('goal-input').focus();
        return;
      }
      if (act === 'del') task.steps = task.steps.filter(function (s) { return s.id !== id; });
      else if (act === 'toggle') step.done = e.target.checked;
      else return;
      save(['tasks']);
      renderSteps(task);
    });

    // Sesión
    $('pause-btn').addEventListener('click', togglePause);
    $('finish-btn').addEventListener('click', function () { endFocus('early'); });
    $('abandon-btn').addEventListener('click', abandon);
    $('skip-break-btn').addEventListener('click', function () { endBreak(false); });
    $('fullscreen-btn').addEventListener('click', toggleFullscreen);
    $('dist-btn').addEventListener('click', function () {
      if ($('dist-form').hidden) openDistractionForm(); else closeDistractionForm();
    });
    $('dist-form').addEventListener('change', function (e) {
      if (e.target.name === 'dist-kind') $('external-tip').hidden = e.target.value !== 'external';
    });
    $('dist-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var text = $('dist-text').value.trim();
      if (!text) { $('dist-text').focus(); return; }
      var kind = document.querySelector('input[name="dist-kind"]:checked').value;
      addDistraction(text.slice(0, 200), kind, $('dist-when').value.trim().slice(0, 60));
      $('dist-text').value = '';
      $('dist-when').value = '';
      closeDistractionForm();
      $('dist-btn').focus();
      toast('Aparcado. Vuelve a tu objetivo.', 2200);
    });
    $('dist-form').addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closeDistractionForm(); $('dist-btn').focus(); }
    });

    // Revisión
    $('dlg-review').addEventListener('cancel', function (e) { e.preventDefault(); });
    $('review-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = e.submitter ? e.submitter.value : (S.settings.autoBreak ? 'break' : 'nobreak');
      finalizeSession(v === 'break');
      $('dlg-review').close();
    });

    // Cierre de jornada
    $('shutdown-btn').addEventListener('click', openShutdown);
    $('dlg-shutdown').addEventListener('close', function () {
      if ($('dlg-shutdown').returnValue !== 'ok') return;
      var tk = todayKey();
      S.daily[tk] = { shutdownAt: new Date(now()).toISOString(), tomorrowNote: $('tomorrow-note').value.trim() };
      save(['daily']);
      toast('Cierre completo ✓ Buen trabajo' + (S.settings.name ? ', ' + S.settings.name : '') + '. Ahora a descansar de verdad.', 5000);
      announce('Cierre completo.');
    });

    // Ritual
    $('ritual-list').addEventListener('change', function (e) {
      var id = e.target.dataset.rit;
      if (!id) return;
      if (e.target.checked) ritualChecks[id] = true; else delete ritualChecks[id];
      var r = ritualScore();
      $('ritual-score').textContent = r.done + '/' + r.total;
      renderRitualSummary();
    });
    $('ritual-list').addEventListener('click', function (e) {
      var id = e.target.dataset.ritDel;
      if (!id) return;
      S.ritual.items = S.ritual.items.filter(function (it) { return it.id !== id; });
      delete ritualChecks[id];
      save(['ritual']);
      renderRitual();
      renderRitualSummary();
    });
    $('ritual-add').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = $('ritual-new').value.trim();
      if (!v) return;
      S.ritual.items.push({ id: store.uid(), text: v.slice(0, 80), enabled: true });
      $('ritual-new').value = '';
      save(['ritual']);
      renderRitual();
      renderRitualSummary();
    });
    $('ritual-reset').addEventListener('click', function () { ritualChecks = {}; renderRitual(); renderRitualSummary(); });
    $('ritual-defaults').addEventListener('click', function () {
      var keep = { ifText: S.ritual.ifText, thenText: S.ritual.thenText };
      S.ritual = store.defaultRitual();
      S.ritual.ifText = keep.ifText;
      S.ritual.thenText = keep.thenText;
      ritualChecks = {};
      save(['ritual']);
      renderRitual();
      renderRitualSummary();
    });
    var saveIfThen = function () {
      S.ritual.ifText = $('if-input').value.trim();
      S.ritual.thenText = $('then-input').value.trim();
      save(['ritual']);
      var item = S.ritual.items.filter(function (it) { return /si-entonces/i.test(it.text); })[0];
      if (item && S.ritual.ifText && S.ritual.thenText && !ritualChecks[item.id]) {
        ritualChecks[item.id] = true;
        var cb = document.querySelector('[data-rit="' + item.id + '"]');
        if (cb) cb.checked = true;
        var r = ritualScore();
        $('ritual-score').textContent = r.done + '/' + r.total;
        renderRitualSummary();
      }
    };
    $('if-input').addEventListener('change', saveIfThen);
    $('then-input').addEventListener('change', saveIfThen);
    $('breath-btn').addEventListener('click', toggleBreath);
    $('ritual-go').addEventListener('click', function () { showView('focus'); $(S.active ? 'pause-btn' : 'goal-input').focus(); });

    // Historial
    $('filter-task').addEventListener('change', function () { historyLimit = 20; renderSessionList(); });
    $('more-sessions').addEventListener('click', function () { historyLimit += 20; renderSessionList(); });
    $('session-list').addEventListener('click', function (e) {
      var id = e.target.dataset.delSession;
      if (!id) return;
      confirmDialog('¿Borrar esta sesión?', 'No se puede deshacer (salvo que tengas un respaldo exportado).', [
        { value: '', label: 'Cancelar' },
        { value: 'yes', label: 'Borrar', cls: 'danger' }
      ]).then(function (v) {
        if (v !== 'yes') return;
        S.sessions = S.sessions.filter(function (s) { return s.id !== id; });
        save(['sessions']);
        renderHistory();
        renderToday();
        toast('Sesión borrada.');
      });
    });
    $('export-json').addEventListener('click', function () {
      store.download('enfoque-intenso-respaldo-' + todayKey() + '.json', JSON.stringify(store.exportData(S), null, 2), 'application/json');
      toast('Respaldo JSON descargado.');
    });
    $('export-csv').addEventListener('click', function () {
      store.download('enfoque-intenso-sesiones-' + todayKey() + '.csv', store.toCSV(S.sessions), 'text/csv;charset=utf-8');
      toast('CSV descargado.');
    });
    $('import-file').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var data;
        try { data = JSON.parse(reader.result); } catch (err) { toast('No se pudo leer: el archivo no es JSON válido.', 5000); return; }
        var problem = store.validateImport(data);
        if (problem) { toast('Importación rechazada: ' + problem, 6000); return; }
        confirmDialog('Importar respaldo', 'El archivo contiene ' + data.sessions.length + ' sesión(es). ¿Quieres fusionarlas con tus datos actuales o reemplazarlo todo?', [
          { value: '', label: 'Cancelar' },
          { value: 'replace', label: 'Reemplazar todo', cls: 'danger' },
          { value: 'merge', label: 'Fusionar', cls: 'primary' }
        ]).then(function (mode) {
          if (!mode) return;
          var before = S.sessions.length;
          store.applyImport(S, data, mode);
          save();
          applyTheme();
          renderAll();
          renderHistory();
          toast(mode === 'merge' ? 'Fusionado: ' + (S.sessions.length - before) + ' sesión(es) nuevas.' : 'Datos reemplazados: ' + S.sessions.length + ' sesión(es).', 5000);
        });
      };
      reader.onerror = function () { toast('No se pudo leer el archivo.'); };
      reader.readAsText(file);
    });

    // Ajustes
    $('settings-form').addEventListener('submit', function (e) { e.preventDefault(); });
    $('settings-form').addEventListener('change', function (e) {
      if (e.target.id === 'set-notif') {
        if (e.target.checked && 'Notification' in window) {
          try {
            Notification.requestPermission().then(function (p) {
              S.settings.notifications = p === 'granted';
              $('set-notif').checked = S.settings.notifications;
              save(['settings']);
              renderNotifHelp();
            }).catch(function () { $('set-notif').checked = false; renderNotifHelp(); });
          } catch (err) { $('set-notif').checked = false; }
        } else {
          S.settings.notifications = false;
          if (!('Notification' in window)) e.target.checked = false;
        }
      }
      readSettings();
      save(['settings']);
      applyTheme();
      renderSettings();
      renderModes();
      renderGreeting();
      renderToday();
      $('settings-saved').textContent = 'Guardado ✓';
      clearTimeout(readSettings._t);
      readSettings._t = setTimeout(function () { $('settings-saved').textContent = ''; }, 2000);
    });
    $('test-sound').addEventListener('click', function () {
      var prev = S.settings.sound;
      S.settings.sound = true;
      chime();
      S.settings.sound = prev;
    });
    $('wipe-btn').addEventListener('click', function () {
      confirmDialog('¿Borrar todos los datos?', 'Se eliminarán sesiones, tareas, ritual y ajustes de este navegador. No se puede deshacer.', [
        { value: '', label: 'Cancelar', cls: 'primary' },
        { value: 'yes', label: 'Borrar todo', cls: 'danger' }
      ]).then(function (v) {
        if (v !== 'yes') return;
        store.wipe();
        S = store.load();
        ritualChecks = {};
        releaseWakeLock();
        applyTheme();
        renderAll();
        renderSettings();
        toast('Todos los datos se borraron.');
      });
    });

    // Teclado
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('dialog[open]')) return;
      var tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;
      if ($('view-focus').hidden) return;
      var key = e.key;
      if (key === ' ' || key === 'Spacebar') {
        if (tag === 'button' || tag === 'a' || tag === 'summary' || tag === 'label') return;
        e.preventDefault();
        if (S.active) togglePause(); else startFocus();
      } else if (key === 'd' || key === 'D') {
        if (S.active && S.active.draft && !S.active.awaitingReview) { e.preventDefault(); openDistractionForm(); }
      } else if (key === 'f' || key === 'F') {
        if (S.active) { e.preventDefault(); toggleFullscreen(); }
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        tick();
        if (S.active) requestWakeLock();
      }
    });

    // Otra pestaña cambió los datos: recarga el estado.
    window.addEventListener('storage', function (e) {
      if (!e.key || e.key.indexOf('ei.') !== 0) return;
      S = store.load();
      applyTheme();
      renderAll();
    });
  }

  // ---------- arranque ----------
  function init() {
    store.onError(function () {
      toast('No se pudo guardar (almacenamiento lleno o bloqueado). Exporta un respaldo.', 6000);
    });
    S = store.load();
    if (!store.isAvailable()) $('storage-warning').hidden = false;
    applyTheme();
    renderTips();
    bind();

    // Restaurar sesión en curso (recarga o cierre de la pestaña).
    if (S.active) {
      var a = S.active;
      var valid = a.timer && typeof a.timer.endsAt === 'number' && (a.timer.phase === 'break' || a.draft);
      if (!valid) { S.active = null; save(['active']); }
    }
    if (S.active && S.active.draft) $('task-input').value = S.active.draft.taskTitle;
    renderAll();
    if (S.active) {
      if (S.active.awaitingReview) openReview();
      else tick();
      if (S.active) requestWakeLock();
    }
    setInterval(tick, 250);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
