# PLAN — App web "enfoque intenso" (para Franco)

## Contexto
Franco quiere una app de una sola página, en español, que le ayude a enfocarse intensamente en **una sola tarea** por sesión. Debe funcionar sin servidor (abrir `index.html` con `file://` y también en GitHub Pages), guardar todo en `localStorage` y basarse en la evidencia sobre trabajo profundo, flujo y gestión de distracciones. El directorio de trabajo `/home/user` está vacío (no hay código existente que reutilizar), así que el proyecto se crea desde cero.

---

## PASO 1 — Hallazgos de la investigación (resumen con fuentes)

| Tema | Hallazgo clave | Qué implica para la app |
|---|---|---|
| **Deep work (Cal Newport, 2016)** | Actividad profesional en concentración sin distracciones que lleva la capacidad cognitiva al límite; opuesto al "trabajo superficial". Cuatro reglas (trabajar en profundidad, aceptar el aburrimiento, dejar las redes, drenar lo superficial), cuatro filosofías de agenda (monástica, bimodal, rítmica, periodística) y **ritual de cierre** ("Shutdown complete"). | Una tarea por sesión, ritual previo y ritual de cierre, sugerir bloques a la misma hora (rítmica). |
| **Medir el trabajo profundo** | Newport recomienda un marcador de **horas de trabajo profundo** como *lead measure* (4DX), marcando los hitos alcanzados; críticos señalan que horas ≠ resultados. | Contar minutos profundos + marcar "¿lograste el objetivo?" + nota de resultado. |
| **Flujo (Csikszentmihalyi)** | Tres condiciones centrales: **objetivos claros, retroalimentación inmediata, equilibrio reto/habilidad**. | Obligar a escribir un objetivo concreto y verificable; barra de progreso visible; autoevaluación de dificultad. |
| **Residuo de atención (Sophie Leroy, 2009; Leroy & Glomb 2018)** | Al cambiar de tarea, parte de la atención sigue en la anterior, sobre todo si quedó sin terminar. Un **plan "listo para retomar"** (anotar dónde te quedaste y qué sigue) reduce el residuo. | Campo "¿dónde lo dejo / próximo paso?" al pausar o terminar; se muestra al iniciar la siguiente sesión de esa tarea. |
| **Interrupciones (Gloria Mark)** | El trabajo interrumpido se retoma en promedio tras **23 min 15 s**; ~44 % de las interrupciones son autoinfligidas; se cambia de pantalla cada ~2 min. | Registro rápido de distracciones sin salir, distinguiendo internas/externas; mostrar cuántas fueron autoinfligidas. |
| **Pensamientos intrusos (Masicampo & Baumeister, 2011)** | Las metas pendientes generan intrusiones; **hacer un plan concreto** para ellas elimina el efecto. | "Aparcar" el pensamiento con una acción futura → se libera la mente. Lista de aparcados al terminar. |
| **Pomodoro (Cirillo)** | Bloques de 25 min indivisibles; descanso corto, largo tras 4. Interrupciones: marcar `'` (interna) y `-` (externa); estrategia **informar–negociar–agendar–devolver la llamada**. | Preset 25/5 con descanso largo cada 4; tipos de distracción; consejo de la estrategia para interrupciones externas. |
| **Ritmos ultradianos (Kleitman, BRAC)** | Ciclo de ~90 min (80–120) en el sueño; su versión diurna tiene **evidencia mixta**; la regla "90 + 20" es divulgativa (Rossi). | Preset 90/20 presentado como opción, sin vender ciencia firme (nota honesta en consejos). |
| **Práctica deliberada (Ericsson 1993)** | Poco o ningún beneficio por encima de **~4 h/día** de práctica intensa; beneficios decrecientes > 2 h. | Aviso suave al superar 4 h de enfoque en el día; meta diaria configurable (por defecto 2–3 h). |
| **Intenciones de implementación (Gollwitzer & Sheeran 2006)** | Planes "si-entonces" tienen efecto medio-grande (d = 0,65) sobre el logro de metas. | Campo opcional "Si me distraigo con ___, entonces ___" en el ritual previo. |
| **Smartphone (Ward 2017)** | "Brain drain" por la mera presencia del móvil — **no replicó** en 2022. | Recomendar alejar el móvil por las notificaciones, sin exagerar la evidencia. |
| **Temporizadores en el navegador** | Chrome limita timers en pestañas de fondo (1/s, luego presupuesto tras 10 s). Solución: guardar `endsAt` y calcular con `Date.now()`, resincronizar en `visibilitychange`. | Lógica del temporizador basada en reloj real, no en contar ticks. |

**Fuentes:**
- Newport / deep work: [Todoist – Deep Work guide](https://todoist.com/inspiration/deep-work), [PositivePsychology – Deep Work](https://positivepsychology.com/?p=165009), [Resumen cap. 4](https://sachinjain024.github.io/awesome-books-mindmap/deep-work/chapters/chapter-04.html)
- Medición: [KeepTheScore – Deep work scoreboard](https://keepthescore.com/blog/posts/deep-work-scoreboard), [Shortform – 4DX of deep work](https://www.shortform.com/blog/?p=30866), [Newport – From Deep Tallies to Deep Schedules](https://www.goodreads.com/author_blog_posts/14358416-from-deep-tallies-to-deep-schedules-a-recent-change-to-my-deep-work-hab?tab=book), [Medir output de deep work](https://goalsandprogress.com/how-to-measure-deep-work-output/)
- Flujo: [Wikipedia – Flow](https://Www.wikipedia.org/wiki/Flow_state), [PMC5973526](https://pmc.ncbi.nlm.nih.gov/articles/PMC5973526), [PMC7033418](https://pmc.ncbi.nlm.nih.gov/articles/PMC7033418), [PositivePsychology – Flow at work](https://positivepsychology.com/flow-at-work/)
- Residuo de atención: [Sophie Leroy – UW Bothell](https://www.uwb.edu/business/faculty/sophie-leroy/attention-residue), [UW Magazine](https://magazine.washington.edu/theres-no-such-thing-as-multitasking-according-to-business-expert-sophie-leroy), [UWB News 2024](https://www.uwb.edu/news/2024/05/17/an-ongoing-study-on-the-success-of-staying-focused)
- Interrupciones: [Gallup – Gloria Mark](https://news.gallup.com/businessjournal/23146/too-many-interruptions-work.aspx)
- Intrusiones/planes: [Masicampo & Baumeister 2011 (PubMed)](https://pubmed.ncbi.nlm.nih.gov/21688924/), [Simply Psychology – Zeigarnik](https://www.simplypsychology.org/zeigarnik-effect.html)
- Pomodoro: [Cirillo – The Pomodoro Technique (PDF)](https://www.faasafety.gov/files/events/SO/SO15/2024/SO15134204/Cirillo_--_Pomodoro_Technique.pdf), [Wikipedia – Pomodoro](https://www.wikipedia.org/wiki/Pomodoro_timer), [FacileThings – interrupciones](https://facilethings.com/blog/en/interruptions-on-pomodoro)
- Ultradianos: [Wikiwand – BRAC](https://www.wikiwand.com/en/articles/Basic_rest_activity_cycle), [PubMed 7870505](https://pubmed.ncbi.nlm.nih.gov/7870505/), [Psychology Today – Biorhythms](https://www.psychologytoday.com/us/articles/200404/biorhythms-get-in-step)
- Práctica deliberada: [PMC6731745](https://pmc.ncbi.nlm.nih.gov/articles/PMC6731745), [Frontiers 2019](https://frontiersin.org/article/10.3389/fpsyg.2019.02396/full)
- Implementation intentions: [Gollwitzer & Sheeran (Konstanz)](https://kops.uni-konstanz.de/entities/publication/2e749bfb-8533-437c-8203-7e788c910c5f), [NCI – Implementation intentions](https://cancercontrol.cancer.gov/brp/research/constructs/implementation-intentions), [MCII meta-análisis](https://pmc.ncbi.nlm.nih.gov/articles/PMC8149892)
- Smartphone: [Ward et al. 2017](https://journals.uchicago.edu/doi/10.1086/691462), [Réplica 2022](https://pubmed.ncbi.nlm.nih.gov/36007374/)
- Timers: [Chrome – timer throttling 88](https://developer.chrome.com/blog/timer-throttling-in-chrome-88), [DEV – countdown fiable](https://dev.to/alphashark/building-a-reliable-countdown-timer-is-harder-than-it-looks-3e53)

---

## PASO 2 — Plan de la app

### 1. Estructura de archivos (`/home/user/enfoque-intenso/`)
```
enfoque-intenso/
├── index.html          # Toda la UI (secciones + diálogos), carga CSS/JS
├── css/styles.css      # Variables de tema claro/oscuro, layout responsivo
├── js/
│   ├── storage.js      # Lectura/escritura localStorage, versión, migración, export/import
│   ├── timer.js        # Máquina de estados del temporizador (basada en reloj real)
│   ├── stats.js        # Rachas, totales, minutos por día, métricas de distracción
│   ├── content.js      # Consejos y ritual (textos en español con fuente)
│   └── app.js          # Arranque, render de secciones, eventos, atajos de teclado
├── favicon.svg
└── README.md           # Cómo abrir (file://) y publicar en GitHub Pages
```
- **Scripts clásicos** (`<script defer src>`), **no** ES modules: los módulos fallan por CORS bajo `file://` en Chrome. Cada archivo expone un único namespace (`window.EI.storage`, etc.).
- Sin dependencias, sin build, sin CDN (funciona offline). Rutas relativas → compatible con GitHub Pages.

### 2. Secciones de la app (navegación por pestañas; en móvil, barra inferior)
1. **Enfocar** (vista principal)
2. **Ritual** (lista previa + plan si-entonces)
3. **Historial** (sesiones, rachas, gráfico, exportar)
4. **Consejos**
5. **Ajustes** (tema, duraciones, sonido, meta diaria, borrar/importar datos)

### 3. Funcionalidades por sección

**A. Enfocar**
- **Selector de tarea/objetivo**: tarea (texto, con autocompletado desde tareas previas mediante `<datalist>`) + **objetivo de la sesión** obligatorio ("Al terminar habré…"), con indicación de hacerlo concreto y verificable. Se muestra el "próximo paso" guardado la última vez para esa tarea (residuo de atención).
- **Divisor en bloques**: botón "Dividir en bloques" → el usuario escribe sub-pasos (uno por línea); la app sugiere cuántos bloques de 25/50/90 caben según su estimación y crea una cola. Cada bloque = una sesión con su propio objetivo. Se marca cada paso al completarlo.
- **Selector de modo**: 25/5 (Pomodoro, descanso largo 15 cada 4), 50/10, 90/20, y personalizado (Ajustes).
- **Temporizador**: anillo SVG de progreso + `mm:ss` grande; botones Iniciar / Pausar / Reanudar / Terminar antes / Abandonar. Título de la pestaña muestra el tiempo (`23:41 · enfoque intenso`).
- **Modo enfoque**: al iniciar, la UI se reduce a tarea, objetivo, temporizador y botón de distracción; opción de pantalla completa (Fullscreen API) y Wake Lock (si está disponible) para que el móvil no se apague.
- **Registro de distracciones** (sin salir): botón "Aparcar pensamiento" o tecla `D` → mini-campo inline; tipo **interna / externa**; opcional "¿cuándo lo atiendo?". Contador visible. Para externas, recordatorio "informar → negociar → agendar → devolver".
- **Cierre de sesión** (diálogo): ¿lograste el objetivo? (sí/parcial/no), nivel de enfoque 1–5, dificultad (muy fácil/justa/muy difícil → equilibrio reto-habilidad), "¿dónde lo dejas / próximo paso?", repaso de pensamientos aparcados (convertir en tarea, descartar). Luego empieza el descanso con sugerencias (moverse, agua, mirar lejos, nada de pantallas).
- **Ritual de cierre del día**: botón "Cerrar jornada" → resumen del día + próximo paso para mañana + frase "Cierre completo".

**B. Ritual previo** (checklist editable, se reinicia en cada sesión)
- Por defecto: objetivo escrito · materiales listos · móvil en otra habitación / silencio · notificaciones y pestañas cerradas · agua a mano · avisé a quien corresponda · respiración 1 min (mini guía de 4-4 opcional) · plan si-entonces "Si me distraigo con ___, entonces ___".
- Puntaje del ritual (x/8) que se guarda con la sesión. Se puede iniciar sin completarlo (no bloquea), pero se sugiere.

**C. Historial y rachas**
- Tarjetas: minutos profundos hoy / semana / total, meta diaria (barra), **racha actual** y **mejor racha** (días consecutivos con ≥1 sesión completada de ≥ 20 min), tasa de objetivos logrados, distracciones por hora, % internas.
- Mapa de calor de los últimos 12 semanas (estilo calendario, CSS grid) y barras de minutos por día de los últimos 14 días (SVG propio).
- Lista de sesiones (filtrar por tarea), con detalle y opción de borrar.
- **Exportar**: JSON (respaldo completo, re-importable) y CSV (sesiones, una fila por sesión; separador `;`, BOM UTF-8 para Excel en español). Descarga vía `Blob` + `<a download>` (funciona en `file://`). **Importar** JSON con validación y opción fusionar/reemplazar.

**D. Consejos**
- Tarjetas breves por tema (deep work, flujo, residuo de atención, distracciones, Pomodoro vs 90 min, límite de ~4 h, ritual de cierre), cada una con una acción práctica y una línea de fuente. Un "consejo del día" rotatorio aparece en Enfocar antes de iniciar. Notas honestas donde la evidencia es mixta (ultradianos, smartphone).

**E. Ajustes**
- Tema: sistema / claro / oscuro. Duraciones personalizadas. Sonido on/off y volumen. Notificaciones del sistema (solo si el navegador las permite). Iniciar descanso automático. Meta diaria (min). Aviso a partir de 4 h. Nombre ("Franco" por defecto en el saludo). Borrar todos los datos (con confirmación).

### 4. Diseño / UX
- Estética sobria y calmada: una sola columna centrada (máx. ~720 px), mucho espacio, tipografía del sistema (`system-ui`), números tabulares para el reloj. Un color de acento (azul profundo en foco, verde suave en descanso) para que el estado se entienda de un vistazo.
- **Tema** con variables CSS (`--bg`, `--fg`, `--accent`…); `prefers-color-scheme` por defecto + `data-theme` forzado desde Ajustes; sin parpadeo (script inline mínimo en `<head>` que aplica el tema guardado).
- **Responsivo**: mobile-first; < 640 px navegación inferior fija y botones grandes (≥ 44 px); ≥ 1024 px historial en dos columnas.
- **Accesibilidad**: HTML semántico, `<dialog>` nativo, etiquetas en todos los campos, foco visible, `aria-live="polite"` para cambios de fase (no cada segundo), contraste AA, `prefers-reduced-motion` desactiva animaciones.
- **Atajos**: `Espacio` iniciar/pausar, `D` aparcar distracción, `Esc` cerrar diálogo, `F` pantalla completa.
- Todo el texto en español; fechas con `Intl.DateTimeFormat('es')`.

### 5. Lógica del temporizador (`timer.js`)
- **Estados**: `idle → focus ⇄ paused → (completed | abandoned) → break → idle`.
- **Basado en reloj real**: al iniciar se guarda `endsAt = Date.now() + duración`. Cada tick (`setInterval` 250 ms + `requestAnimationFrame` solo para el anillo cuando es visible) calcula `restante = endsAt − Date.now()`. Al pausar se guarda `remainingMs`; al reanudar `endsAt = Date.now() + remainingMs`. Se acumula `pausedMs` para estadísticas.
- `visibilitychange` resincroniza al volver a la pestaña; si el tiempo terminó en segundo plano, se finaliza con la hora correcta.
- **Persistencia de la sesión activa** en `localStorage` (`ei.active`) en cada cambio de estado: si se recarga o cierra la pestaña, al volver se restaura (sigue corriendo o se marca como completada si ya pasó `endsAt`).
- **Aviso al terminar**: tono generado con Web Audio (sin archivos), `navigator.vibrate` en móvil, cambio de título de pestaña, y `Notification` si hay permiso (no se garantiza bajo `file://`; se degrada sin errores). El `AudioContext` se "desbloquea" con el clic de Iniciar.
- **Terminar antes**: cuenta los minutos reales; se registra como completada si ≥ 80 % del bloque, si no como "parcial".
- **Ciclo Pomodoro**: contador de bloques del ciclo; descanso largo cada 4 en modo 25.
- Minutos profundos registrados = `tiempo transcurrido − pausas` (solo fase de foco).

### 6. Modelo de datos en localStorage (prefijo `ei.`, JSON)
```js
ei.version   = 1
ei.settings  = { theme:'system', durations:{ p25:{focus:25,brk:5,long:15,every:4},
                 p50:{focus:50,brk:10}, p90:{focus:90,brk:20}, custom:{focus:40,brk:8} },
                 sound:true, volume:0.6, notifications:false, autoBreak:true,
                 dailyGoalMin:180, warnAfterMin:240, name:'Franco', lastMode:'p50' }
ei.tasks     = [{ id, title, createdAt, archived:false, nextStep:'',
                  steps:[{ id, text, done:false }] }]
ei.sessions  = [{ id, taskId, taskTitle, goal, mode:'p50', plannedMin:50,
                  startedAt, endedAt, focusMs, pausedMs, pauses:0,
                  status:'completed'|'partial'|'abandoned',
                  goalMet:'yes'|'partial'|'no', focusRating:1-5,
                  difficulty:'easy'|'right'|'hard', ritualScore:6, ritualTotal:8,
                  ifThen:'', nextStep:'',
                  distractions:[{ at, text, kind:'internal'|'external',
                                  when:'', resolved:false }] }]
ei.ritual    = { items:[{ id, text, enabled:true }], ifText, thenText }  // checklist editable + plan si-entonces
ei.active    = { state, sessionDraft, endsAt, remainingMs, phase, cycleCount } | null
ei.daily     = { 'AAAA-MM-DD': { shutdownAt, tomorrowNote } }
ei.cycle     = { count, date }   // bloques completados hoy (para el descanso largo Pomodoro)
```
- Fechas en ISO; el "día" se calcula en hora local. IDs con `crypto.randomUUID()` (fallback a `Date.now()+random`).
- `storage.js` envuelve todo en `try/catch` (modo privado / cuota llena → aviso no bloqueante y la app sigue en memoria) y tiene `migrate()` por versión.
- Las **rachas** se calculan desde `sessions` (no se guardan), evitando inconsistencias.
- Export JSON = `{ app:'enfoque-intenso', version, exportedAt, settings, tasks, sessions, ritual, daily }`.

### 7. Criterios de prueba (verificación)
Probaré con Playwright (Chromium preinstalado) contra `file:///home/user/enfoque-intenso/index.html`, más revisión manual de capturas:
1. **Carga bajo `file://`** sin errores en consola; todas las secciones navegables.
2. **Temporizador**: con reloj simulado (`page.clock` de Playwright) un bloque de 25 min termina exactamente, dispara el cierre y pasa a descanso; pausa/reanudar conserva el tiempo; 4 bloques → descanso largo.
3. **Pestaña en segundo plano / recarga**: recargar a mitad de sesión restaura el tiempo restante correcto; si `endsAt` ya pasó, se registra completada.
4. **Distracciones**: tecla `D` abre el campo sin pausar el reloj; se guardan con tipo y aparecen en el cierre.
5. **Historial/rachas**: con datos sembrados (días consecutivos, un hueco, sesiones < 20 min) la racha actual y la mejor son correctas; totales de hoy/semana correctos.
6. **Export/import**: el JSON exportado se reimporta y deja los datos idénticos; el CSV abre con acentos correctos; un JSON inválido se rechaza con mensaje.
7. **Temas**: claro/oscuro/sistema cambian sin parpadeo y persisten; contraste AA verificado en ambos.
8. **Responsivo**: capturas a 375×812 (móvil) y 1440×900 (PC); sin desbordes horizontales; navegación inferior en móvil.
9. **localStorage no disponible**: la app funciona y muestra aviso.
10. **Teclado/accesibilidad**: todo operable sin ratón; diálogos atrapan el foco y se cierran con `Esc`.
11. **GitHub Pages**: rutas relativas verificadas sirviendo la carpeta con `python3 -m http.server` (simula hosting estático).

### 8. Orden de implementación
1. `index.html` + `styles.css` (estructura, temas, responsivo) → 2. `storage.js` → 3. `timer.js` → 4. Enfocar + distracciones + cierre → 5. Ritual → 6. `stats.js` + Historial + export/import → 7. Consejos + Ajustes → 8. README → 9. Pruebas Playwright y capturas para revisión.

Al final te enviaré capturas (móvil y PC, claro y oscuro). No se hará commit/push a ningún repositorio salvo que lo pidas.
