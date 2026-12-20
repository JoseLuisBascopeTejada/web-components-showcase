# Constitución del proyecto

Principios que ninguna spec, plan o tarea puede violar. Cambiarlos requiere decisión explícita del dueño del proyecto.

## 1. Gratuidad
- Solo tecnologías, librerías, servicios y hosting con plan gratuito suficiente para el proyecto completo.
- Toda dependencia nueva documenta licencia, peso aproximado (gzip) y por qué no basta CSS/WAAPI.
- No se incrustan videos ni imágenes de terceros sin licencia. Las referencias visuales son grabaciones propias o enlaces a la fuente original.

## 2. Rendimiento (presupuesto)
| Métrica | Objetivo | Verificación |
|---|---|---|
| LCP (móvil, 4G simulada) | <= 1.8 s | CI: Lighthouse CI (modo navegación) |
| CLS | <= 0.02 | CI: Lighthouse CI (modo navegación) |
| INP | <= 100 ms | Manual: checklist Chrome DevTools MCP (posible user-flow en fase posterior) |
| TBT | <= 150 ms | CI: Lighthouse CI (modo navegación) |
| JS inicial en home | <= 80 KB gzip | CI: Lighthouse CI (`resource-summary:script:size`) |
| JS inicial por página de categoría | <= 120 KB gzip | CI: Lighthouse CI (`resource-summary:script:size`) |
| FPS de animaciones | >= 55 en equipo medio; >= 30 con degradación en gama baja | Manual: checklist Chrome DevTools MCP |
| Long tasks durante interacción | < 50 ms | Manual: checklist Chrome DevTools MCP (posible user-flow en fase posterior) |

- El presupuesto automatizable (LCP, CLS, TBT, JS inicial y accesibilidad) se verifica en CI con Lighthouse CI en modo navegación; si se incumple, el build falla.
- INP, long tasks durante la interacción y FPS no están cubiertos por la puerta automática de Lighthouse CI: se verifican manualmente con la checklist de Chrome DevTools MCP (trazas de rendimiento, CPU throttling 4x/6x, FPS) en la puerta de salida de cada fase. Se evaluará un job de Lighthouse user-flow en una fase posterior.
- `resource-summary:script:size` de Lighthouse CI se acepta como comprobación del presupuesto «gzip»; 1 KB = 1024 bytes.

## 3. Animación
- Orden de preferencia: CSS -> Web Animations API -> librería ligera -> librería pesada. Bajar un nivel exige justificación escrita.
- Animar solo `transform` y `opacity` salvo excepción documentada. Prohibido animar `width`, `height`, `top`, `left`, `margin` y `box-shadow` grande.
- `will-change` solo durante la animación; se retira al terminar.
- Eventos de mouse: listeners `passive`, lectura de coordenadas en el evento y trabajo visual en `requestAnimationFrame`.
- Efectos de cursor (custom, trail, magnetic) se desactivan con `(pointer: coarse)`.

## 4. Carga
- Nada pesado en la carga inicial: demos con JS se cargan mediante carga diferida con un controlador propio usando `IntersectionObserver` e `import()` dinámico; las directivas de isla de Astro no aplican porque no se usa framework de UI. El presupuesto de carga inicial (LCP, CLS, TBT, JS) se verifica con Lighthouse CI en modo navegación; las métricas de interacción y FPS siguen la verificación manual de §2.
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
Toda demo muestra: vista previa, código copiable, prompt copiable, badge de costo (bajo/medio/alto) con nota de una línea, alternativa ligera (cuando exista; `lightAlternative` es opcional) y referencia visual. Sus presupuestos de rendimiento se rigen por §2: lo automatizable se verifica en CI y lo interactivo/FPS en la checklist manual.

## 7. Proceso
- SDD obligatorio: spec -> plan -> tasks -> implementación -> verificación (ver `AGENTS.md`).
- Docker Compose es el entorno de ejecución oficial.
- Ninguna fase se da por cerrada sin pasar su puerta de salida.