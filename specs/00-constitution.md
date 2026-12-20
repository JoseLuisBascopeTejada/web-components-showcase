# Constitución del proyecto

Principios que ninguna spec, plan o tarea puede violar. Cambiarlos requiere decisión explícita del dueño del proyecto.

## 1. Gratuidad
- Solo tecnologías, librerías, servicios y hosting con plan gratuito suficiente para el proyecto completo.
- Toda dependencia nueva documenta licencia, peso aproximado (gzip) y por qué no basta CSS/WAAPI.
- No se incrustan videos ni imágenes de terceros sin licencia. Las referencias visuales son grabaciones propias o enlaces a la fuente original.

## 2. Rendimiento (presupuesto)
| Métrica | Objetivo |
|---|---|
| LCP (móvil, 4G simulada) | <= 1.8 s |
| CLS | <= 0.02 |
| INP | <= 100 ms |
| TBT | <= 150 ms |
| JS inicial en home | <= 80 KB gzip |
| JS inicial por página de categoría | <= 120 KB gzip |
| FPS de animaciones | >= 55 en equipo medio; >= 30 con degradación en gama baja |
| Long tasks durante interacción | < 50 ms |

- El presupuesto se verifica en CI con Lighthouse CI; si se incumple, el build falla.

## 3. Animación
- Orden de preferencia: CSS -> Web Animations API -> librería ligera -> librería pesada. Bajar un nivel exige justificación escrita.
- Animar solo `transform` y `opacity` salvo excepción documentada. Prohibido animar `width`, `height`, `top`, `left`, `margin` y `box-shadow` grande.
- `will-change` solo durante la animación; se retira al terminar.
- Eventos de mouse: listeners `passive`, lectura de coordenadas en el evento y trabajo visual en `requestAnimationFrame`.
- Efectos de cursor (custom, trail, magnetic) se desactivan con `(pointer: coarse)`.

## 4. Carga
- Nada pesado en la carga inicial: demos con JS se cargan con `client:visible`/`client:idle` o `import()` bajo demanda.
- Máximo **un** canvas/WebGL activo a la vez en toda la página.
- Toda demo con animación continua se pausa fuera del viewport (`IntersectionObserver`) y con la pestaña oculta (`visibilitychange`).
- Media (poster, video) con dimensiones reservadas (sin CLS), `loading="lazy"` y `preload="none"`.
- Máximo 2 familias tipográficas, con `font-display: swap`.

## 5. Adaptación y accesibilidad
- Toda animación respeta `prefers-reduced-motion: reduce` con alternativa estática.
- Detección de nivel de dispositivo (`low | mid | high`) y degradación automática (menos partículas, 30 FPS, poster estático).
- Navegación por teclado y foco visible en todo elemento interactivo. Contraste WCAG AA.
- Cada demo declara fallback para APIs no universales (scroll-driven animations, View Transitions) con `@supports` o detección.

## 6. Contenido de cada demo
Toda demo muestra: vista previa, código copiable, prompt copiable, badge de costo (bajo/medio/alto) con nota de una línea, alternativa ligera y referencia visual.

## 7. Proceso
- SDD obligatorio: spec -> plan -> tasks -> implementación -> verificación (ver `AGENTS.md`).
- Docker Compose es el entorno de ejecución oficial.
- Ninguna fase se da por cerrada sin pasar su puerta de salida.