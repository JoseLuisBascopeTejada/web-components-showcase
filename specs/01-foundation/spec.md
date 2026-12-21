# Spec Fase 1: Fundación

Estado: aprobada (decisiones de revisión D1–D14 aplicadas)
Depende de: `specs/00-constitution.md`

## 1. Objetivo
Dejar lista la plataforma sobre la que se construirán todas las demos: proyecto Astro dockerizado, contrato de demos, registro, componentes base de UI, detección de nivel de dispositivo, gestor global de animación, CI con presupuesto de rendimiento y despliegue vacío.

## 2. Alcance
Incluye:
- Proyecto Astro + TypeScript ejecutándose solo con Docker Compose.
- Layout, navegación y páginas vacías de cada ruta.
- Contrato `mount/destroy` y esquema `meta.json`.
- Registro de demos generado desde `src/demos/**/meta.json`.
- Componentes `DemoCard`, `CodeTabs` (Shiki en build), `CostBadge`.
- Utilidades de plataforma: `device-tier`, `raf-loop` compartido y `canvas-gate` (un solo canvas activo). Las demos son autocontenidas y no importan estas utilidades.
- 2 demos de ejemplo que validan el contrato: una CSS pura y una con JS e `IntersectionObserver`.
- GitHub Actions con Lighthouse CI (presupuesto automatizable) y checklist manual de rendimiento (INP, long tasks de interacción y FPS).
- Despliegue inicial en Cloudflare Pages.

No incluye:
- Demos reales de las categorías (Fases 2 a 5).
- Capturas/videos finales (Fase 6).
- Contenido de `/rendimiento` (solo página con título).

## 3. Rutas
`/`, `/botones`, `/cards`, `/formularios`, `/fondos`, `/mouse`, `/transiciones`, `/rendimiento`, `/demo/[id]`.

## 4. Contrato de demos

```ts
export type DeviceTier = 'low' | 'mid' | 'high';

export interface DemoContext {
  tier: DeviceTier;
  reducedMotion: boolean;
  maxFps: number;          // 30 en low; 60 en mid/high
  dpr: number;             // tope: low 1, mid 1.5, high 2
  signal: AbortSignal;     // se aborta en destroy
}

export interface DemoInstance {
  pause(): void;
  resume(): void;
  destroy(): void;         // limpia listeners, rAF, canvas, observers
}

export type MountDemo = (
  el: HTMLElement,
  ctx: DemoContext
) => DemoInstance | Promise<DemoInstance>;
```

Las demos CSS puras no exportan `mount`; solo aportan HTML/CSS.

- **`DemoContext` es un objeto vivo (D5):** la plataforma actualiza en sitio `tier`, `maxFps`, `dpr` y `reducedMotion` durante la vida de la demo; las demos leen esos campos en cada frame. No se añaden callbacks ni miembros nuevos al contrato.
- **Demos autocontenidas (D9):** cada demo es copiable y no importa helpers de plataforma (`raf-loop`, `device-tier`, `canvas-gate`). Usa su propio `requestAnimationFrame` con limpieza y obedece `pause()`, `resume()` y `destroy()`. `raf-loop` es de uso interno de la plataforma (`device-tier` y el controlador de `DemoCard`).
- **Degradación (D6):** con FPS sostenidos por debajo de 45 se baja un nivel; por debajo de 28 se pasa a `low`; no hay subidas automáticas de nivel. Topes de `dpr`: `low` 1, `mid` 1.5, `high` 2; `maxFps`: 30 en `low` y 60 en `mid`/`high`.

## 5. Esquema `meta.json`

```json
{
  "id": "button-ripple",
  "title": "Botón con ripple",
  "category": "botones",
  "tech": ["css", "js"],
  "cost": "bajo",
  "costNote": "Solo transform/opacity; ~10 líneas de JS.",
  "lightAlternative": "button-fill-hover",
  "requiresJs": true,
  "heavy": false,
  "canvas": false,
  "preview": { "poster": "poster.webp", "video": "preview.webm" },
  "prompt": "prompt.txt",
  "tags": ["click", "feedback"]
}
```

Valores válidos: `category` in `botones | cards | formularios | fondos | mouse | transiciones`; `cost` in `bajo | medio | alto`. El build falla si un `meta.json` es inválido, si una referencia o implicación no se cumple o si faltan archivos requeridos por la convención.

- **Archivos por demo (D3):** `demo.html`, `demo.css`, `demo.js` (solo si `requiresJs` es `true`), `prompt.txt`, poster obligatorio referenciado en `preview.poster` y vídeo opcional en `preview.video`. `tech` es un array no vacío de strings; `tags` es un array de strings. La pestaña de código JS solo aparece si existe `demo.js`.
- **`lightAlternative` (D1):** opcional (string o `null`). Si está presente y no es `null`, debe referenciar un `id` existente distinto del propio `id`; el build falla en caso contrario.
- **`canvas` (D2):** booleano, por defecto `false`. `canvas: true` implica `heavy: true`, significa que la demo toma turno en `canvas-gate` y es la única que puede usar canvas/WebGL. `heavy: true` con `canvas: false` solo indica carga diferida sin canvas. El build valida `canvas: true ⇒ heavy: true` y `heavy: true ⇒ requiresJs: true`.
- **`heavy` (D14):** booleano. `heavy: true` exige `requiresJs: true` porque una demo pesada siempre tiene ejecución diferida (`demo.js`) que cargar; el build falla si `heavy: true` y `requiresJs: false`.
- **Carga de código (D4):** en demos `heavy`, el módulo ejecutable `demo.js` se carga bajo demanda con `import()`; las pestañas de código son HTML estático resaltado en build con Shiki.

## 6. Requisitos funcionales
- **RF-1:** `docker compose up dev` levanta el sitio en `http://localhost:4321` con recarga en caliente en Windows (polling activado).
- **RF-2:** `docker compose run --rm build` genera `dist/` estático sin errores.
- **RF-3:** el registro lista demos por categoría a partir de los `meta.json` y valida su esquema, la convención de archivos, las implicaciones `requiresJs` ↔ `demo.js`, `heavy: true ⇒ requiresJs: true` y `canvas: true ⇒ heavy: true`, y las referencias de `lightAlternative`.
- **RF-4:** `DemoCard` muestra vista previa, pestañas HTML/CSS/Prompt (más JS solo si existe `demo.js`), badge de costo y alternativa ligera cuando exista. Las demos con `heavy: true` muestran poster y botón "Ejecutar" y cargan su módulo `demo.js` bajo demanda con `import()`; las pestañas de código son HTML estático resaltado en build con Shiki.
- **RF-5:** `device-tier` clasifica el dispositivo con `hardwareConcurrency`, `deviceMemory`, `Save-Data` y un micro-benchmark de FPS en los primeros frames, y puede degradar en caliente (por debajo de 45 FPS sostenidos baja un nivel; por debajo de 28 FPS pasa a `low`; sin subidas automáticas).
- **RF-6:** `raf-loop` ofrece un único bucle `requestAnimationFrame` compartido con suscripción/desuscripción y límite de FPS. Es de uso interno de la plataforma (`device-tier` y el controlador de `DemoCard`); las demos no lo importan y usan su propio rAF (D9).
- **RF-7:** `canvas-gate` garantiza un único canvas/WebGL activo; al activar otro, pausa el anterior. Solo las demos con `canvas: true` (que implican `heavy: true`) toman turno en el gate; `heavy: true` sin `canvas` es solo carga diferida sin canvas.
- **RF-8:** toda demo con JS se pausa fuera del viewport y con la pestaña oculta, vía el wrapper de `DemoCard`.
- **RF-9:** `prefers-reduced-motion: reduce` se expone en `ctx.reducedMotion` y en una variable CSS global.
- **RF-10:** la CI ejecuta build y Lighthouse CI en modo navegación en cada push/PR y falla si se incumple un presupuesto automatizable (LCP, CLS, TBT, JS inicial y accesibilidad). INP, long tasks durante la interacción y FPS no se asertan en LHCI: se verifican con una checklist manual en Chrome DevTools MCP (trazas de rendimiento, CPU throttling 4x/6x, FPS) y se evaluará un job de Lighthouse user-flow en una fase posterior. `resource-summary:script:size` se acepta como comprobación del presupuesto «gzip» (1 KB = 1024 bytes).
- **RF-11:** el sitio se despliega en Cloudflare Pages (proyecto `web-components-showcase`, Git integration, rama `main`, build `npm run build`, salida `dist`, `NODE_VERSION=22.23.4`) desde `main`.

## 7. Criterios de aceptación (medibles)
- **CA-1:** home vacía: LCP <= 1.8 s, CLS <= 0.02, TBT <= 150 ms en Lighthouse móvil.
- **CA-2:** JS inicial de la home <= 30 KB gzip en esta fase.
- **CA-3:** Lighthouse accesibilidad = 100 en `/` y en una página de categoría.
- **CA-4:** las 2 demos de ejemplo cumplen: son autocontenidas (no importan helpers de plataforma), se pausan fuera de viewport, `destroy()` no deja listeners ni rAF activos (verificado en DevTools), respetan reduced-motion y leen `ctx` vivo en cada frame si lo usan.
- **CA-5:** un `meta.json` inválido (incluidos `lightAlternative` inexistente o igual al propio id, `canvas: true` sin `heavy: true`, `requiresJs` incoherente con `demo.js` o archivos de la convención ausentes) hace fallar el build con mensaje claro.
- **CA-6:** `docker compose up dev` funciona en Windows sin Node instalado en el host.
- **CA-7:** el pipeline de CI pasa en verde en `main` y el despliegue es accesible por URL pública.
- **CA-8:** la checklist manual de rendimiento (INP <= 100 ms, long tasks durante la interacción < 50 ms, FPS >= 55 en equipo medio y >= 30 con degradación en gama baja) se ejecuta con Chrome DevTools MCP (trazas de rendimiento, CPU throttling 4x/6x) y se documenta en la PR de cierre.

## 8. Notas técnicas
- Docker: `node:22.23.4-alpine` para `dev` y `build`; `node:22.23.4-bookworm-slim` con Chromium para `lighthouse` (D8). Volumen con nombre para `node_modules`; `server.host = 0.0.0.0`; `vite.server.watch.usePolling = true` en Windows.
- Servicios previstos: `dev`, `build`, `lighthouse` (bajo `profile`). Comandos: `docker compose up dev`, `docker compose run --rm build`, `docker compose --profile lighthouse run --rm lighthouse` (D12).
- Carga diferida de demos con un controlador propio usando `IntersectionObserver` e `import()` dinámico; sin directivas de isla de Astro (D11).
- Cloudflare Pages: Git integration, rama `main`, build `npm run build`, salida `dist`, `NODE_VERSION=22.23.4`, proyecto `web-components-showcase` (D10).
- Presupuesto: LHCI en modo navegación cubre LCP, CLS, TBT, JS inicial y accesibilidad; INP, long tasks de interacción y FPS se verifican con checklist manual de Chrome DevTools MCP y posible Lighthouse user-flow en fase posterior (D7, D13).
- Mantener sin dependencias de cliente salvo las estrictamente necesarias; documentar cada una.

## 9. Reparto
- **Agente A:** todo salvo las 2 demos de ejemplo.
- **Agente B:** las 2 demos de ejemplo y su `meta.json`, tras acordar con A el contrato (sección 4). No modifica el contrato; las demos son autocontenidas (D9).

## 10. Puerta de salida
CA-1 a CA-8 cumplidos y verificados. Solo entonces se abre `specs/02-css-demos/`.

## 11. Decisiones de revisión
- **D1 (Q-1):** `lightAlternative` es opcional (string o `null`); si existe, debe referenciar un `id` existente distinto del propio y el build falla en caso contrario.
- **D2 (Q-2):** `meta.json` añade `canvas` booleano (por defecto `false`); `canvas: true` implica `heavy: true` y toma turno en `canvas-gate`; solo esas demos pueden usar canvas/WebGL; `heavy: true` sin `canvas` es carga diferida sin canvas.
- **D3 (Q-3):** convención de archivos `demo.html`, `demo.css`, `demo.js` (solo si `requiresJs`), `prompt.txt`, poster obligatorio y vídeo opcional; `tech` es array no vacío de strings y `tags` array de strings; la pestaña JS solo aparece si existe `demo.js`.
- **D4 (Q-4):** en demos `heavy`, el módulo ejecutable `demo.js` se carga bajo demanda con `import()`; las pestañas de código son HTML estático resaltado en build con Shiki.
- **D5 (Q-5):** `DemoContext` es un objeto vivo; `tier`, `maxFps`, `dpr` y `reducedMotion` se actualizan en sitio y las demos los leen en cada frame; sin callbacks ni miembros nuevos en el contrato.
- **D6 (Q-6):** topes de DPR `low` 1, `mid` 1.5, `high` 2; `maxFps` 30 en `low` y 60 en el resto; degradación por debajo de 45 FPS sostenidos (un nivel) y de 28 FPS (a `low`), sin subidas automáticas.
- **D7 (Q-7):** Lighthouse CI en modo navegación cubre LCP, CLS, TBT, JS y accesibilidad; INP, long tasks de interacción y FPS quedan fuera de la puerta CI y se verifican con checklist manual en Chrome DevTools MCP; posible job de Lighthouse user-flow en fase posterior; `resource-summary:script:size` se acepta como comprobación del presupuesto «gzip» con 1 KB = 1024 bytes.
- **D8 (Q-8):** imágenes Docker `node:22.23.4-alpine` para `dev`/`build` y `node:22.23.4-bookworm-slim` con Chromium para `lighthouse`.
- **D9 (Q-9):** las demos son autocontenidas y copiables: no importan helpers de plataforma (`raf-loop`, `device-tier`, `canvas-gate`), usan su propio `requestAnimationFrame` con limpieza y cumplen `pause()`/`resume()`/`destroy()` y el `ctx` vivo; `raf-loop` lo usa solo la plataforma.
- **D10 (Q-10):** Cloudflare Pages por Git integration, rama `main`, build `npm run build`, salida `dist`, `NODE_VERSION=22.23.4`, proyecto `web-components-showcase`.
- **D11:** las directivas de isla de Astro solo aplican a componentes de framework; la carga diferida se hace con un controlador propio usando `IntersectionObserver` e `import()` dinámico.
- **D12:** el comando de auditoría es `docker compose --profile lighthouse run --rm lighthouse`.
- **D13:** la constitución (§2, §4, §6) y RF-10 separan los presupuestos verificables por Lighthouse CI (modo navegación) de los verificados manualmente (INP, long tasks de interacción y FPS), sin cambiar los objetivos numéricos.
- **D14:** `heavy: true` exige `requiresJs: true`; el build falla si una demo declara `heavy: true` con `requiresJs: false`.