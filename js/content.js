/* enfoque intenso — textos: consejos, ritual por defecto, ideas de descanso */
(function () {
  'use strict';
  window.EI = window.EI || {};

  var tips = [
    {
      tag: 'Trabajo profundo',
      title: 'Una sola tarea, sin distracciones',
      text: 'Cal Newport define el trabajo profundo como la actividad realizada en concentración libre de distracciones que lleva tu capacidad cognitiva al límite. Lo superficial (correo, mensajes, logística) se hace aparte.',
      action: 'Antes de iniciar, cierra todo lo que no sea esta tarea: pestañas, correo, chat.',
      source: 'Newport, «Deep Work» (2016).'
    },
    {
      tag: 'Agenda',
      title: 'Bloques a la misma hora',
      text: 'Newport describe cuatro formas de agendar el trabajo profundo: monástica, bimodal, rítmica y periodística. La rítmica —un bloque fijo cada día— es la más fácil de sostener porque elimina la decisión de cuándo empezar.',
      action: 'Elige una hora fija para tu primer bloque del día y protégela como una reunión.',
      source: 'Newport, «Deep Work» (2016).'
    },
    {
      tag: 'Flujo',
      title: 'Objetivo claro, feedback inmediato, reto justo',
      text: 'Csikszentmihalyi identificó tres condiciones para entrar en flujo: objetivos claros, retroalimentación inmediata y equilibrio entre el reto y tu habilidad.',
      action: 'Escribe un objetivo verificable para cada bloque. Si te aburres, sube el reto; si te agobias, divide la tarea.',
      source: 'Csikszentmihalyi (1990, 1996); revisiones en PMC5973526 y PMC7033418.'
    },
    {
      tag: 'Residuo de atención',
      title: 'Deja la tarea anterior «cerrada»',
      text: 'Al cambiar de tarea, parte de tu atención se queda en la anterior, sobre todo si quedó sin terminar. Sophie Leroy mostró que anotar un plan «listo para retomar» —dónde te quedaste y qué sigue— reduce ese residuo.',
      action: 'Al terminar cada bloque, escribe el próximo paso concreto. La app te lo mostrará la próxima vez.',
      source: 'Leroy (2009); Leroy y Glomb, Organization Science (2018).'
    },
    {
      tag: 'Distracciones',
      title: 'Aparca, no persigas',
      text: 'Las metas pendientes generan pensamientos intrusos. Masicampo y Baumeister encontraron que hacer un plan concreto para esa meta elimina la interferencia, aunque no la cumplas todavía.',
      action: 'Cuando te venga algo a la mente, pulsa D, anótalo con un «cuándo» y vuelve a la tarea.',
      source: 'Masicampo y Baumeister, J. Pers. Soc. Psychol. (2011).'
    },
    {
      tag: 'Interrupciones',
      title: 'Una interrupción cuesta más de lo que parece',
      text: 'En los estudios de Gloria Mark, el trabajo interrumpido se retomaba en promedio tras 23 minutos, y cerca del 44 % de las interrupciones eran autoinfligidas.',
      action: 'Mira en el Historial qué porcentaje de tus distracciones son internas: es lo que más puedes controlar.',
      source: 'Gloria Mark, entrevista en Gallup Business Journal.'
    },
    {
      tag: 'Pomodoro',
      title: 'Informar, negociar, agendar, devolver',
      text: 'Francesco Cirillo propone tratar cada pomodoro de 25 minutos como indivisible. Ante una interrupción externa: informa que estás ocupado, negocia un momento, agéndalo y devuelve la llamada al terminar.',
      action: 'Usa bloques de 25 min cuando te cueste arrancar o la tarea sea árida; descanso largo cada 4.',
      source: 'Cirillo, «The Pomodoro Technique».'
    },
    {
      tag: 'Duración',
      title: '¿25, 50 o 90 minutos?',
      text: 'El ciclo de ~90 minutos (Kleitman) está bien documentado en el sueño, pero su versión diurna tiene evidencia mixta; la regla «90 + 20» es más divulgativa que científica. Lo que sí importa es que el bloque sea lo bastante largo para entrar en la tarea.',
      action: 'Empieza con 25 o 50 y alarga cuando notes que el temporizador te interrumpe en pleno flujo.',
      caveat: 'Evidencia mixta: usa la duración que te funcione, no la «oficial».',
      source: 'Kleitman (BRAC); estudios sobre ritmos ultradianos diurnos (PubMed 7870505).'
    },
    {
      tag: 'Límites',
      title: 'Unas 4 horas de verdad al día',
      text: 'En los estudios de práctica deliberada de Ericsson, los expertos rara vez sostenían más de ~4 horas diarias de práctica intensa, con beneficios decrecientes por encima de 2 horas.',
      action: 'Fija una meta diaria realista (2–3 h) y celebra cumplirla en lugar de exprimir más.',
      source: 'Ericsson, Krampe y Tesch-Römer (1993); revisión en PMC6731745.'
    },
    {
      tag: 'Planificación',
      title: 'Plan si-entonces',
      text: 'Las intenciones de implementación («si ocurre X, entonces haré Y») mostraron un efecto medio-grande (d = 0,65) sobre el logro de metas en un metaanálisis de 94 estudios.',
      action: 'Completa el plan si-entonces del Ritual: «Si me distraigo con el móvil, entonces lo pongo en otra habitación».',
      source: 'Gollwitzer y Sheeran (2006).'
    },
    {
      tag: 'Móvil',
      title: 'Lejos y en silencio',
      text: 'Un estudio famoso (Ward, 2017) afirmó que la mera presencia del móvil reduce la capacidad cognitiva, pero una réplica de 2022 no encontró el efecto. Lo que sí está claro es que las notificaciones interrumpen.',
      action: 'Silencia las notificaciones y deja el móvil fuera de tu alcance durante el bloque.',
      caveat: 'El efecto «brain drain» no se replicó; la razón para alejarlo son las interrupciones.',
      source: 'Ward et al. (2017); réplica en Acta Psychologica (2022).'
    },
    {
      tag: 'Medición',
      title: 'Cuenta horas profundas… y resultados',
      text: 'Newport recomienda llevar un marcador de horas de trabajo profundo (una «medida de avance» que controlas). Pero horas no es igual a progreso: registra también si cumpliste el objetivo.',
      action: 'Revisa cada semana tus minutos profundos y tu tasa de objetivos logrados en el Historial.',
      source: 'Newport, «Deep Work»; McChesney et al., «The 4 Disciplines of Execution».'
    },
    {
      tag: 'Cierre',
      title: 'Ritual de cierre de jornada',
      text: 'Newport propone terminar el día con un ritual explícito —revisar pendientes, anotar el primer paso de mañana y decir «cierre completo»— para que la mente descanse de verdad.',
      action: 'Pulsa «Cerrar jornada» al terminar tu último bloque del día.',
      source: 'Newport, «Deep Work» (2016).'
    },
    {
      tag: 'Aburrimiento',
      title: 'Entrena la tolerancia al aburrimiento',
      text: 'Si cada momento de espera lo llenas con el móvil, tu cerebro se acostumbra a la novedad constante y le cuesta sostener la atención. Newport lo llama «aceptar el aburrimiento».',
      action: 'En los descansos, no mires pantallas: camina, estira, mira por la ventana.',
      source: 'Newport, «Deep Work», regla 2.'
    }
  ];

  var ritual = [
    'Escribí un objetivo concreto para esta sesión',
    'Tengo a mano todo lo que necesito',
    'El móvil está lejos y en silencio',
    'Cerré notificaciones, correo y pestañas ajenas',
    'Tengo agua (y fui al baño)',
    'Avisé a quien pueda interrumpirme',
    'Hice 1 minuto de respiración',
    'Escribí mi plan si-entonces'
  ];

  var breakIdeas = [
    'Levántate y camina un poco.',
    'Bebe agua.',
    'Mira algo lejano (descansa la vista).',
    'Estira cuello, hombros y espalda.',
    'Nada de redes ni correo: deja la mente en blanco.',
    'Respira despacio unas cuantas veces.'
  ];

  window.EI.content = { tips: tips, ritual: ritual, breakIdeas: breakIdeas };
})();
