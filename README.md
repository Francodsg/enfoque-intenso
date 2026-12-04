# enfoque intenso

App web de una sola página, en español, para enfocarte intensamente en **una sola tarea** por sesión. Sin servidor, sin dependencias, sin cuentas: todo se guarda en tu navegador (`localStorage`).

## Qué incluye

- **Temporizador de trabajo profundo**: bloques de 25 / 50 / 90 minutos (más uno personal) con descansos; descanso largo cada 4 pomodoros.
- **Tarea + objetivo de la sesión**: obligatorio escribir qué vas a lograr; se muestra el «próximo paso» que anotaste la vez anterior.
- **Dividir en bloques**: anota los pasos de la tarea y usa cada uno como objetivo de un bloque.
- **Registro de distracciones**: pulsa `D` durante la sesión, anota el pensamiento (interno o externo) y sigue. Al cerrar, decides qué hacer con cada uno.
- **Cierre de sesión**: ¿lograste el objetivo?, nivel de enfoque, dificultad (equilibrio reto-habilidad) y próximo paso.
- **Ritual previo** editable, plan si-entonces y respiración guiada de 1 minuto.
- **Historial y rachas**: minutos de hoy / semana / total, racha actual y mejor, mapa de calor de 12 semanas, barras de 14 días, tasa de objetivos logrados y distracciones por hora.
- **Exportar** JSON (respaldo) y CSV (hoja de cálculo); **importar** JSON (fusionar o reemplazar).
- **Consejos** basados en investigación (Newport, Csikszentmihalyi, Leroy, Gloria Mark, Cirillo, Ericsson, Gollwitzer…), con notas cuando la evidencia es mixta.
- **Ritual de cierre de jornada** («Cierre completo»).
- Modo **claro / oscuro / sistema**, diseño **responsivo** (PC y móvil), accesible con teclado.

## Cómo usarla

### Opción 1: abrir el archivo
Descarga la carpeta y abre `index.html` con doble clic. Funciona con `file://`, sin conexión.

### Opción 2: GitHub Pages
1. Sube el contenido de esta carpeta a un repositorio.
2. En *Settings → Pages*, elige la rama y la carpeta raíz.
3. Abre la URL que te da GitHub. Todas las rutas son relativas, no hace falta configuración.

> Los datos se guardan por navegador y por dirección: lo que registres en `file://` no aparecerá en la versión de GitHub Pages. Usa **Exportar JSON** e **Importar** para moverlos.

## Atajos de teclado (vista Enfocar)

| Tecla | Acción |
|---|---|
| `Espacio` | Iniciar / pausar / reanudar |
| `D` | Aparcar un pensamiento o distracción |
| `F` | Pantalla completa |
| `Esc` | Cerrar formularios y diálogos |

## Estructura

```
index.html        Interfaz (secciones y diálogos)
css/styles.css    Temas claro/oscuro y diseño responsivo
js/content.js     Consejos, ritual por defecto e ideas de descanso
js/storage.js     localStorage, migraciones, export/import JSON y CSV
js/timer.js       Temporizador basado en el reloj real (Date.now)
js/stats.js       Rachas, totales, mapa de calor
js/app.js         Lógica de la interfaz
favicon.svg
PLAN.md           Investigación, fuentes y plan de diseño
```

Detalles técnicos:
- Scripts clásicos (no módulos ES) para que funcione con `file://`.
- El temporizador guarda la hora de fin y calcula el tiempo restante con `Date.now()`, así no se desfasa aunque el navegador ralentice la pestaña en segundo plano. Si recargas o cierras la pestaña a mitad de sesión, al volver se restaura.
- Aviso al terminar: sonido generado con Web Audio, vibración en móvil, título de la pestaña y notificación del sistema (si el navegador la permite).

## Datos (claves de localStorage)

`ei.version`, `ei.settings`, `ei.tasks`, `ei.sessions`, `ei.ritual`, `ei.active`, `ei.daily`, `ei.cycle`. El formato completo está descrito en `PLAN.md`.
