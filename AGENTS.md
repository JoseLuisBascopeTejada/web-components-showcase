# AGENTS.md

Proyecto: **Web Components Showcase**, galería de componentes y animaciones web con rendimiento estable.
Este archivo lo leen los agentes de OpenCode en cada sesión. Si algo aquí choca con una spec, manda `specs/00-constitution.md`.

## Metodología: SDD (Spec-Driven Development)

Nunca se implementa sin spec aprobada. Ciclo por fase:

1. `spec.md`: qué y por qué, con criterios de aceptación medibles.
2. `plan.md`: cómo (decisiones técnicas, archivos, riesgos).
3. `tasks.md`: tareas pequeñas, ordenadas y verificables.
4. Implementación: una tarea a la vez, referenciando su ID (p. ej. `T-03`).
5. Verificación: checklist de la constitución + Lighthouse CI.

Reglas:
- Si falta información en la spec, el agente pregunta; no inventa.
- Si la implementación obliga a cambiar la spec, se actualiza la spec primero y se avisa.
- Cada commit referencia la fase y la tarea: `feat(f1): T-03 registro de demos`.

## Stack

- Astro (salida estática), TypeScript, CSS moderno.
- Vanilla TS por defecto; React solo en islas que lo justifiquen (documentado en su spec).
- Shiki en build time para resaltar código.
- Hosting: Cloudflare Pages (principal). CI: GitHub Actions + Lighthouse CI.
- Todo gratuito. Antes de añadir una dependencia, verificar licencia y peso, y justificarla en la spec.

## Entorno de ejecución

- Desarrollo en **Windows con Docker Compose**. No asumir Node, npm ni Python instalados en el host.
- Todo comando (`install`, `dev`, `build`) se ejecuta con `docker compose run --rm <servicio> ...` o `docker compose up`; la auditoría local se ejecuta con `docker compose --profile lighthouse run --rm lighthouse`.
- En Windows, el watcher necesita polling dentro del contenedor.

## Agentes

- **Agente A (plataforma):** estructura Astro, registro de demos, contrato `mount/destroy`, gestor global de rAF/canvas, detección de nivel de dispositivo, CI, Lighthouse, Docker.
- **Agente B (demos):** implementa componentes por categoría siguiendo el contrato y el esquema `meta.json`. No modifica el contrato; si necesita un cambio, lo propone en la spec.
- Ambos respetan el contrato definido en `specs/01-foundation/spec.md`. No tocan archivos del otro sin acordarlo.

## Convenciones

- Código e identificadores en inglés. Specs, README y comentarios de documentación en español.
- Commits con Conventional Commits: `feat`, `fix`, `docs`, `perf`, `chore`, `refactor`.
- Una demo = una carpeta `src/demos/<categoria>/<id>/` con `meta.json`, código fuente y preview. Las demos no importan entre sí.
- Cada demo es copiable: HTML/CSS/JS autocontenidos, sin depender del layout de la página.
- **Demos are self-contained:** cada demo es copiable y no importa helpers de plataforma (`raf-loop`, `device-tier`, `canvas-gate`); usa su propio `requestAnimationFrame` con limpieza y cumple `pause()`/`resume()`/`destroy()` y el `ctx` vivo.
- Cada demo debe funcionar bajo `prefers-reduced-motion: reduce` con un estado estático equivalente.
- Antes de dar una tarea por terminada: build sin errores y checklist de rendimiento de la constitución.

## Estructura prevista

```
src/
  components/      # DemoCard, CodeTabs, CostBadge, Nav...
  layouts/
  pages/           # /, /botones, /cards, /formularios, /fondos, /mouse, /transiciones, /rendimiento, /demo/[id]
  demos/<categoria>/<id>/
  lib/             # registry, device-tier, raf-loop, canvas-gate
specs/
docker-compose.yml
```