# Tareas Fase 1: Fundación

- Acompaña a `specs/01-foundation/plan.md` y `specs/01-foundation/spec.md`.
- Estado: propuesta actualizada con las decisiones D1–D13.
- Orden: `T-01` a `T-25`. Cada tarea es pequeña y verificable; los comandos de verificación se ejecutan **siempre con Docker Compose**, nunca con Node del host.
- Reparto: **Agente A** plataforma; **Agente B** solo las dos demos de ejemplo (`T-10`, `T-11`) y la verificación conjunta (`T-19`, `T-24`, `T-25`). B no modifica el contrato, el esquema ni el registro.
- Formato de commit: `tipo(f1): T-xx descripción` con tipos permitidos por `AGENTS.md` (`feat`, `fix`, `docs`, `perf`, `chore`, `refactor`).

## Punto de congelación del contrato y paralelismo

- **Contrato, esquema y registro quedan congelados al terminar `T-06`.**
  - Contrato: `src/lib/demo-contract.ts` (`T-04`).
  - Esquema y validación: `src/lib/demo-schema.ts` (`T-05`).
  - Registro y validación de build: `src/lib/demo-registry.ts` (`T-06`).
  - Convenciones de carpeta: ver `plan.md` §2.1 y §2.2 (supuestos S-03, S-04, S-05).
- **Agente B puede empezar en paralelo en cuanto termine `T-06`**, sin esperar a `T-07`–`T-09`:
  - `T-10` (demo CSS pura) y `T-11` (demo JS) solo dependen de `T-06`.
  - Se ejecutan a la vez que A trabaja en `T-07`–`T-09` y `T-12`–`T-16`.
- Camino crítico de A: `T-01 → T-02 → T-03 → T-04 → T-05 → T-06 → T-07/T-08/T-09 → T-12 → T-13/T-14/T-15 → T-16 → T-17 → T-18 → T-19 → T-20 → T-21 → T-22 → T-23 → T-24`. `T-25` puede ejecutarse en paralelo tras `T-19` y es dependencia de `T-24`.
- `T-19`, `T-24` y `T-25` son conjuntas (A + B). `T-22` requiere una acción manual del propietario (cuenta de Cloudflare y conexión del repositorio).

## Resumen de tareas

| ID | Título | Owner | Depende de | Requisitos |
|---|---|---|---|---|
| T-01 | Manifiestos npm, TypeScript y helper `install` | A | — | base de RF-1, RF-2 |
| T-02 | `Dockerfile`, entrypoint y servicios `dev`/`build`/`lighthouse` | A | T-01 | RF-1, RF-2, CA-6 |
| T-03 | Proyecto Astro, configuración y polling en Windows | A | T-02 | RF-1, RF-2 |
| T-04 | Contrato de demos (`demo-contract.ts`) | A | T-02 | RF-4 |
| T-05 | Esquema `meta.json` con `astro/zod` | A | T-04 | RF-3, CA-5 |
| T-06 | Registro de demos y validación en build | A | T-03, T-05 | RF-2, RF-3, CA-5 |
| T-07 | `raf-loop` compartido | A | T-02 | RF-6 |
| T-08 | `canvas-gate` de canvas único | A | T-02 | RF-7 |
| T-09 | `device-tier` (señales, probe y degradación) | A | T-07 | RF-5, RF-6, RF-9 |
| T-10 | Demo CSS pura de ejemplo | B | T-06 | RF-4, RF-9, CA-4 |
| T-11 | Demo JS de ejemplo con `IntersectionObserver` y pausa | B | T-06 | RF-4, RF-8, RF-9, CA-4 |
| T-12 | `global.css`, `BaseLayout`, `Nav`, home y `/rendimiento` | A | T-03 | RF-9, CA-1, CA-3 |
| T-13 | `CostBadge.astro` | A | T-12 | RF-4 |
| T-14 | `CodeTabs.astro` con Shiki en build | A | T-06, T-12 | RF-2, RF-4, CA-3 |
| T-15 | Pestañas accesibles y copiar (`code-tabs-client.ts`) | A | T-14 | RF-4, CA-3 |
| T-16 | `DemoCard.astro`, `CategoryView` y páginas de rutas | A | T-06, T-12, T-13, T-14, T-15 | RF-2, RF-3, RF-4, CA-1, CA-2, CA-3 |
| T-17 | Controlador cliente de tarjetas (modos `static` y `visible`) | A | T-07, T-09, T-16 | RF-4, RF-5, RF-6, RF-8, RF-9, CA-4 |
| T-18 | Modo `heavy` y `canvas-gate` en tarjetas (solo `canvas: true`) | A | T-08, T-17 | RF-4, RF-7, RF-8, CA-4 |
| T-19 | Integración y verificación de las 2 demos de ejemplo | A + B | T-10, T-11, T-16, T-17, T-18 | RF-4, RF-5, RF-6, RF-8, RF-9, CA-4 |
| T-20 | Configuración de Lighthouse CI y presupuesto local | A | T-19 | RF-10, CA-1, CA-2, CA-3 |
| T-21 | Workflow de GitHub Actions | A | T-20 + remoto GitHub | RF-10, CA-7 |
| T-22 | Conexión y despliegue en Cloudflare Pages | A + propietario | T-21 | RF-11, CA-7 |
| T-23 | README de desarrollo y despliegue | A | T-20, T-22 | RF-11 |
| T-24 | Puerta de salida Fase 1 (CA-1 a CA-8) | A + B | todas (incluida T-25) | RF-1…RF-11, CA-1…CA-8 |
| T-25 | Checklist manual de rendimiento (INP, long tasks de interacción, FPS) | A + B | T-19 | RF-10, CA-8 |

## Hitos y commits sugeridos

| Hito | Tareas | Commits sugeridos |
|---|---|---|
| M0 — Base Docker y Astro | T-01…T-04 | `chore(f1): T-01 manifiestos npm y helper install` · `feat(f1): T-02 entorno Docker Compose` · `feat(f1): T-03 proyecto Astro y polling` · `feat(f1): T-04 contrato de demos` |
| M1 — Contrato y registro | T-05…T-06 | `feat(f1): T-05 esquema de meta.json` · `feat(f1): T-06 registro de demos` |
| M2 — Librerías de plataforma | T-07…T-09 | `feat(f1): T-07 bucle rAF compartido` · `feat(f1): T-08 canvas-gate` · `feat(f1): T-09 device-tier` |
| M3 — Demos de ejemplo y UI base | T-10…T-16 | `feat(f1): T-10 demo CSS de ejemplo` · `feat(f1): T-11 demo JS de ejemplo` · `feat(f1): T-12 layout y navegación` · `feat(f1): T-13 CostBadge` · `feat(f1): T-14 CodeTabs con Shiki` · `feat(f1): T-15 pestañas accesibles y copia` · `feat(f1): T-16 DemoCard y páginas` |
| M4 — Ciclo de vida de tarjetas | T-17…T-19 | `feat(f1): T-17 controlador de tarjetas` · `feat(f1): T-18 modo heavy y canvas-gate` · `feat(f1): T-19 integración de demos de ejemplo` |
| M5 — CI, Lighthouse y checklist manual | T-20…T-21, T-25 | `feat(f1): T-20 presupuesto de Lighthouse CI` · `feat(f1): T-21 pipeline de CI` · `perf(f1): T-25 checklist manual de rendimiento` |
| M6 — Despliegue, documentación y salida | T-22…T-24 | `chore(f1): T-22 despliegue en Cloudflare Pages` · `docs(f1): T-23 documentación de desarrollo y despliegue` · `chore(f1): T-24 verificación de la puerta de salida` |

---

## M0 — Base Docker y Astro

### T-01 — Manifiestos npm, TypeScript y helper `install`

- **Owner:** A. **Depende de:** —. **Requisitos:** base de RF-1, RF-2.
- **Commit:** `chore(f1): T-01 manifiestos npm y helper install`
- **Archivos:** `package.json`, `tsconfig.json`, `.nvmrc`, `docker-compose.yml` (solo servicio `install`), `package-lock.json` (generado).
- **Detalle:**
  - `package.json`: `private: true`, `type: "module"`, scripts `dev` (`astro dev`), `build` (`astro build`), `preview`, `check` (`astro check`), `lighthouse` (`lhci autorun`).
  - Dependencia exacta `astro@7.5.2`; devDependencies exactas `typescript@6.0.3`, `@astrojs/check@0.9.12`, `@lhci/cli@0.18.0`. Sin Zod directo (se usa `astro/zod`), sin Shiki directo, sin React.
  - `tsconfig.json` extiende `astro/tsconfigs/strict`; `.nvmrc` contiene `22.23.4`.
  - Servicio `install` con imagen `node:22.23.4-alpine`, perfil `tools`, volumen `.:/app`, comando `npm install --package-lock-only`.
- **Verificación (Docker Compose):**
  1. `docker compose --profile tools run --rm install` genera `package-lock.json` sin Node en el host.
  2. `docker compose --profile tools run --rm install node -e "const p=require('./package-lock.json').packages; console.log(p['node_modules/astro'].version, p['node_modules/typescript'].version)"` muestra `7.5.2 6.0.3`.
  3. Repetir el paso 1 no produce cambios en el lockfile (idempotente).

### T-02 — `Dockerfile`, entrypoint y servicios `dev`/`build`/`lighthouse`

- **Owner:** A. **Depende de:** T-01. **Requisitos:** RF-1, RF-2, CA-6.
- **Commit:** `feat(f1): T-02 entorno Docker Compose`
- **Archivos:** `Dockerfile`, `docker/entrypoint.sh`, `.dockerignore`, `.gitattributes`, `docker-compose.yml` (servicios `dev`, `build`, `lighthouse` y volumen `node_modules`).
- **Detalle:**
  - Target `app` sobre `node:22.23.4-alpine`: `npm ci` con sello SHA-256 del lockfile en `node_modules/.lock.sha256`, `COPY . .`, `ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]`. `.dockerignore` excluye `node_modules`, `dist`, `.astro`, `.git`, `.lighthouseci`.
  - Target `lighthouse` sobre `node:22.23.4-bookworm-slim` con `chromium`, `ca-certificates`, `fonts-liberation`, `CHROME_PATH=/usr/bin/chromium` y `npm ci`; no monta `node_modules`.
  - `docker/entrypoint.sh` compara el SHA-256 de `package-lock.json` con el sello y ejecuta `npm ci` solo si cambió; después `exec "$@"`. `.gitattributes` fuerza `*.sh text eol=lf`.
  - Compose: `dev` (target `app`, `4321:4321`, bind `.:/app`, volumen `node_modules`), `build` (target `app`, mismos montajes, `npm run build`), `lighthouse` (perfil `lighthouse`, target `lighthouse`, monta `./dist` en solo lectura, `./lighthouserc.cjs` y `./.lighthouseci`).
- **Verificación (Docker Compose):**
  1. `docker compose build dev build lighthouse` termina sin errores.
  2. `docker compose run --rm dev node -v` muestra `v22.23.4`.
  3. `docker compose run --rm dev sh -lc 'ls node_modules/astro >/dev/null && echo deps-ok'` muestra `deps-ok` (el volumen con nombre se sembró desde la imagen).
  4. `git ls-files --eol docker/entrypoint.sh` (o inspección del archivo) confirma LF, no CRLF.

### T-03 — Proyecto Astro, configuración y polling en Windows

- **Owner:** A. **Depende de:** T-02. **Requisitos:** RF-1, RF-2.
- **Commit:** `feat(f1): T-03 proyecto Astro y polling`
- **Archivos:** `astro.config.ts`, `public/favicon.svg`, `src/pages/index.astro` (home mínima provisional).
- **Detalle:** `output: 'static'`, `server: { host: true, port: 4321 }`, `vite.server.watch: { usePolling: true, interval: 300 }`, `markdown.shikiConfig: { theme: 'github-dark' }`; sin adapters ni integraciones. `ASTRO_TELEMETRY_DISABLED=1` en la imagen.
- **Verificación (Docker Compose):**
  1. `docker compose run --rm dev npm run check` termina sin errores.
  2. `docker compose run --rm build` genera `dist/index.html` y el comando termina con código 0.
  3. `docker compose up -d dev`; `docker compose exec dev wget -qO- http://127.0.0.1:4321` devuelve el HTML de la home; editar un texto de `index.astro` en Windows y guardar se refleja en el navegador sin reiniciar el contenedor (polling/HMR). Terminar con `docker compose down`.

### T-04 — Contrato de demos (`demo-contract.ts`)

- **Owner:** A. **Depende de:** T-02. **Requisitos:** RF-4.
- **Commit:** `feat(f1): T-04 contrato de demos`
- **Archivos:** `src/lib/demo-contract.ts`.
- **Detalle:** tipos `DeviceTier`, `DemoContext`, `DemoInstance`, `MountDemo` idénticos a la spec §4; solo tipos, sin runtime. Exportar además `DemoCategory` y la lista de categorías válidas para reutilizarla en esquema y registro. No añadir callbacks ni propiedades al contrato: `DemoContext` es un objeto vivo cuyos campos `tier`, `maxFps`, `dpr` y `reducedMotion` se actualizan en sitio y las demos los leen en cada frame (D5).
- **Verificación (Docker Compose):** `docker compose run --rm dev npm run check` pasa; revisión de que las firmas coinciden literalmente con la spec §4.

## M1 — Contrato y registro (congelación al cerrar T-06)

### T-05 — Esquema `meta.json` con `astro/zod`

- **Owner:** A. **Depende de:** T-04. **Requisitos:** RF-3, CA-5.
- **Commit:** `feat(f1): T-05 esquema de meta.json`
- **Archivos:** `src/lib/demo-schema.ts`.
- **Detalle:**
  - Esquema Zod (D1–D3) para `id` (`^[a-z0-9]+(-[a-z0-9]+)*$`), `title`, `category` (enum de 6), `tech` (array no vacío de strings), `cost` (`bajo|medio|alto`), `costNote`, `lightAlternative` (opcional o `null`; si existe, id válido y distinto del propio `id`), `requiresJs`, `heavy`, `canvas` (booleano, por defecto `false`; `canvas: true` ⇒ `heavy: true`), `preview` (`poster` obligatorio, `video` opcional), `prompt` (por defecto `prompt.txt`), `tags` (array de strings).
  - Función pura de validación cruzada de una entrada contra el conjunto de ids y archivos disponibles; devuelve lista de errores con ruta y mensaje, sin lanzar en el primer fallo.
- **Verificación (Docker Compose):** `docker compose run --rm dev npm run check` pasa. La prueba funcional de aceptación y rechazo se hace en T-06.

### T-06 — Registro de demos y validación en build

- **Owner:** A. **Depende de:** T-03, T-05. **Requisitos:** RF-2, RF-3, CA-5.
- **Commit:** `feat(f1): T-06 registro de demos`
- **Archivos:** `src/lib/demo-registry.ts`, `src/pages/index.astro` (importa el registro para garantizar su evaluación), `src/pages/botones.astro` mínimo provisional si se necesita otra página que lo importe.
- **Detalle:**
  - `import.meta.glob` eager para `/src/demos/*/*/meta.json` (`import: 'default'`), fuentes `?raw` (`html`, `css`, `js`, `txt`) y assets `?url` (`svg`, `webp`, `avif`, `png`, `jpg`, `jpeg`, `webm`, `mp4`); comprobación de existencia de `demo.js` con glob perezoso.
  - Parseo tolerante de JSON mal formado; validación Zod + reglas cruzadas del plan §2.2 (carpeta = `category`/`id`, ids únicos, archivos de la convención D3 existen, `requiresJs` ↔ `demo.js`, `heavy ⇒ requiresJs`, `canvas ⇒ heavy`, `lightAlternative` opcional/`null` o existe y no es el propio id, rutas relativas simples).
  - Acumular errores y lanzar `DemoRegistryError` con mensaje multilínea por archivo; exportar `demos`, `getDemo`, `getDemosByCategory`, `getDemoIds` ordenados por categoría y título.
- **Verificación (Docker Compose):**
  1. Sin demos, `docker compose run --rm build` termina con código 0 y genera `dist/`.
  2. Crear temporalmente `src/demos/botones/tmp-invalid/meta.json` con `category` inválida (o `cost` inválida): `docker compose run --rm build` falla con código distinto de 0 y el mensaje nombra `src/demos/botones/tmp-invalid/meta.json`. Eliminar el fixture.
  3. Crear temporalmente un `meta.json` válido con `lightAlternative: "no-existe"` (o igual al propio `id`): el build falla con código distinto de 0 y un mensaje que menciona `lightAlternative` y el id inexistente/el propio id. Eliminar el fixture.
  4. Crear temporalmente un `meta.json` válido con `canvas: true` y `heavy: false` (con `requiresJs: true` y `demo.js`): el build falla con código distinto de 0 y un mensaje que menciona `canvas` y `heavy`. Eliminar el fixture.
  5. `docker compose run --rm build` vuelve a pasar.
- **Congelación:** al completar esta tarea, `demo-contract.ts`, `demo-schema.ts`, `demo-registry.ts` y las convenciones de archivos quedan congelados. **Agent B puede iniciar T-10 y T-11.**

## M2 — Librerías de plataforma (A; en paralelo con B tras T-06)

### T-07 — `raf-loop` compartido

- **Owner:** A. **Depende de:** T-02. **Requisitos:** RF-6.
- **Commit:** `feat(f1): T-07 bucle rAF compartido`
- **Archivos:** `src/lib/raf-loop.ts`.
- **Detalle:** API y comportamiento del plan §3.1: `subscribeRaf`, `setRafFpsLimit`, `setRafFrameListener`, `getRafSnapshot`; un único rAF; límite efectivo `min(global, suscripción)` con margen de 1 ms; `deltaMs` acotado a `[0, 100]` y 0 en el primer frame; suspensión con `document.hidden` y reinicio de marcas al volver; limpieza de callbacks que lanzan; mutaciones seguras durante el frame; inerte en SSR. Uso interno de la plataforma (D9): `device-tier` y el controlador de `DemoCard`; las demos no lo importan.
- **Verificación (Docker Compose):** `docker compose run --rm dev npm run check` pasa. Con una página temporal `src/pages/dev-raf.astro` servida por `docker compose up dev`, comprobar en consola del navegador: un solo rAF con dos suscriptores; límite de 30 FPS efectivo; al desuscribir todos `getRafSnapshot().running === false`; cambio de visibilidad no produce delta gigante; un callback que lanza no impide el de los demás. Eliminar la página temporal.

### T-08 — `canvas-gate` de canvas único

- **Owner:** A. **Depende de:** T-02. **Requisitos:** RF-7.
- **Commit:** `feat(f1): T-08 canvas-gate`
- **Archivos:** `src/lib/canvas-gate.ts`.
- **Detalle:** API y comportamiento del plan §3.2: `acquireCanvas(owner, onRevoked)`, `currentCanvasOwner`, `subscribeCanvasOwner`; el nuevo lease se activa antes de llamar a `onRevoked` del anterior y `acquireCanvas` no retorna hasta que `onRevoked` termina; mismo owner idempotente; release de lease obsoleto no libera al dueño actual; reentrancia: gana la última adquisición; errores en `onRevoked` no dejan estado inconsistente. Solo lo usa el controlador para tarjetas `canvas: true`; las demos no lo importan (D2, D9).
- **Verificación (Docker Compose):** `docker compose run --rm dev npm run check` pasa. Con una página temporal servida por `docker compose up dev`, comprobar en consola: dos leases excluyentes, orden de `onRevoked` antes de retornar la nueva adquisición, `active` pasa a `false` en el lease revocado, release obsoleto no libera al actual, reentrancia y suscripción de cambios. Eliminar la página temporal.

### T-09 — `device-tier` (señales, probe y degradación)

- **Owner:** A. **Depende de:** T-07. **Requisitos:** RF-5, RF-6, RF-9.
- **Commit:** `feat(f1): T-09 device-tier`
- **Archivos:** `src/lib/device-tier.ts`.
- **Detalle:** API y reglas del plan §3.3: `classifyDevice` pura (`saveData`, `hardwareConcurrency`, `deviceMemory`, señales ausentes neutrales); perfil `{ tier, maxFps, dpr, reducedMotion, reasons }` con topes `low 1 / mid 1.5 / high 2` y `maxFps 30` solo en `low`; probe de ~30 frames visibles con `raf-loop`, omitido con `prefers-reduced-motion: reduce`; solo degrada (nunca sube; D6): `< 45` FPS sostenidos baja un nivel, `< 28` a `low`; monitorización en caliente por ventana móvil de 60 frames con dos ventanas consecutivas e histéresis; cambios de `matchMedia` de reduced motion notifican; SSR devuelve perfil neutro `mid`; `startDeviceTierMonitor()` idempotente.
- **Verificación (Docker Compose):** `docker compose run --rm dev npm run check` pasa. Con página temporal servida por `docker compose up dev` y consola/DevTools: matriz de `classifyDevice` (save-data, 2/4/8 núcleos, 2/4/8 GB, señales ausentes); en DevTools con CPU throttling fuerte el probe baja como máximo el nivel esperado y nunca lo sube; emular `prefers-reduced-motion: reduce` actualiza `profile.reducedMotion` y no ejecuta probe; ocultar pestaña cancela el probe. Eliminar la página temporal.

## M3 — Demos de ejemplo (B, en paralelo) y UI base (A)

### T-10 — Demo CSS pura de ejemplo

- **Owner:** B. **Depende de:** T-06. **Requisitos:** RF-4, RF-9, CA-4.
- **Commit:** `feat(f1): T-10 demo CSS de ejemplo`
- **Archivos:** `src/demos/<categoria>/<id>/meta.json`, `demo.html`, `demo.css`, `prompt.txt`, `poster.svg` (o imagen propia equivalente).
- **Detalle:**
  - Ids ilustrativos alineados con el ejemplo de la spec: `botones/button-fill-hover`; B puede elegir otros ids válidos antes de empezar sin tocar la plataforma (el registro y LHCI los descubren).
  - `requiresJs: false`, `heavy: false`, `canvas: false`, `lightAlternative` ausente o `null` (D1), `preview.video` ausente; `preview.poster` apunta a un SVG propio existente; `tech` es un array no vacío que incluye `"css"`; `tags` es un array de strings (D3).
  - Animación solo CSS; bajo `@media (prefers-reduced-motion: reduce)` muestra un estado estático equivalente sin movimiento; el HTML no depende del CSS del sitio y el CSS no usa selectores globales del documento.
- **Verificación (Docker Compose):** `docker compose run --rm build` termina con código 0 e incluye la demo en el registro (se comprobará en la página de categoría en T-16/T-19). Revisión de `meta.json` contra el esquema de T-05. El resultado visual integrado se cierra en T-19.

### T-11 — Demo JS de ejemplo con `IntersectionObserver` y pausa

- **Owner:** B. **Depende de:** T-06. **Requisitos:** RF-4, RF-8, RF-9, CA-4.
- **Commit:** `feat(f1): T-11 demo JS de ejemplo`
- **Archivos:** `src/demos/<categoria>/<id>/meta.json`, `demo.html`, `demo.css`, `demo.js`, `prompt.txt`, `poster.svg` (o imagen propia equivalente).
- **Detalle:**
  - Ids ilustrativos: `botones/button-ripple` con `lightAlternative: "button-fill-hover"` (apunta a T-10); B puede cambiarlos de mutuo acuerdo con A antes de T-19.
  - `requiresJs: true`, `heavy: false`, `canvas: false`; `demo.js` exporta `mount(el, ctx): DemoInstance` (JavaScript plano, sin imports ni helpers de plataforma, autocontenido, D9): animación continua con rAF propio, `pause()` cancela rAF y congela estado, `resume()` lo reanuda, `destroy()` cancela rAF, timers y listeners y es idempotente.
  - Lee `ctx.tier`, `ctx.maxFps`, `ctx.dpr` y `ctx.reducedMotion` dentro de su bucle (no solo en `mount`) para adaptarse en caliente (D5); respeta `ctx.reducedMotion` (estado estático equivalente, sin animación continua) y `@media (prefers-reduced-motion: reduce)`; listeners atados a `ctx.signal` cuando aplique.
- **Verificación (Docker Compose):** `docker compose run --rm dev npm run check` y `docker compose run --rm build` pasan; la demo aparece en el registro; revisar que `demo.js` no importa nada de `src/lib` ni de otra demo (D9). La verificación de pausa, reanudación, reduced motion y `destroy()` sin rAF/listeners activos se realiza en T-19 con `DemoCard`.

### T-12 — `global.css`, `BaseLayout`, `Nav`, home y `/rendimiento`

- **Owner:** A. **Depende de:** T-03. **Requisitos:** RF-9, CA-1, CA-3.
- **Commit:** `feat(f1): T-12 layout y navegación`
- **Archivos:** `src/styles/global.css`, `src/layouts/BaseLayout.astro`, `src/components/Nav.astro`, `src/pages/index.astro`, `src/pages/rendimiento.astro`.
- **Detalle:**
  - `global.css`: reset mínimo, tipografía del sistema (sin fuentes externas ni peticiones de red), foco visible, `:root { --reduced-motion: 0 }` y `@media (prefers-reduced-motion: reduce) { :root { --reduced-motion: 1 } }`.
  - `BaseLayout`: `<html lang="es">`, `<title>`/descripción, enlace «Saltar al contenido», `<Nav>`, `<main id="contenido">`, pie; sin `<script>` global.
  - `Nav`: enlaces a las seis categorías y `/rendimiento`, `aria-current="page"` en la ruta activa, navegación con teclado.
  - Home: enlaces a las seis categorías, sin `DemoCard` ni scripts propios; `/rendimiento`: solo título y descripción.
- **Verificación (Docker Compose):**
  1. `docker compose run --rm build` pasa y `docker compose run --rm build sh -lc "! grep -q '<script' dist/index.html && echo home-sin-js"` muestra `home-sin-js`.
  2. `docker compose up -d dev`, revisar `/` y `/rendimiento` en el navegador: skip link funciona con teclado, foco visible, `aria-current` correcto, sin fuentes externas en la pestaña Network; con emulación de `prefers-reduced-motion: reduce`, `getComputedStyle(document.documentElement).getPropertyValue('--reduced-motion')` devuelve `1` (y `0` sin emulación). Terminar con `docker compose down`.

### T-13 — `CostBadge.astro`

- **Owner:** A. **Depende de:** T-12. **Requisitos:** RF-4.
- **Commit:** `feat(f1): T-13 CostBadge`
- **Archivos:** `src/components/CostBadge.astro`.
- **Detalle:** muestra el costo (`bajo`, `medio`, `alto`) con etiqueta textual visible (no solo color), contraste suficiente y `costNote` asociada de forma accesible; sin JS.
- **Verificación (Docker Compose):** `docker compose run --rm dev npm run check` y `docker compose run --rm build` pasan; revisión de contraste/etiqueta textual. La comprobación visual integrada se hace en T-16/T-19.

### T-14 — `CodeTabs.astro` con Shiki en build

- **Owner:** A. **Depende de:** T-06, T-12. **Requisitos:** RF-2, RF-4, CA-3.
- **Commit:** `feat(f1): T-14 CodeTabs con Shiki`
- **Archivos:** `src/components/CodeTabs.astro`.
- **Detalle:**
  - Renderiza en servidor con `<Code code={...} lang="html|css|js|text" theme="github-dark" />` de `astro:components` (Shiki en build, sin Shiki en cliente); pestañas HTML, CSS y Prompt siempre, JS solo si hay `demo.js` (D3); paneles inactivos con `hidden`. En demos `heavy` las pestañas siguen siendo HTML estático en build (D4).
  - ARIA de pestañas (`tablist`, `tab`, `aria-controls`, `aria-selected`, `tabpanel`, `aria-labelledby`), ids únicos por demo; botón «Copiar» por panel; sin lógica interactiva todavía (se añade en T-15).
- **Verificación (Docker Compose):** `docker compose run --rm build` pasa. Con una página temporal que use `CodeTabs` con fuentes de ejemplo, `docker compose up dev` y ver en el HTML servido: bloques resaltados de Shiki, pestaña JS ausente cuando no hay JS, paneles inactivos con `hidden` y atributos ARIA correctos; comprobar que no se sirve ningún chunk de Shiki al cliente. Eliminar la página temporal.

### T-15 — Pestañas accesibles y copiar (`code-tabs-client.ts`)

- **Owner:** A. **Depende de:** T-14. **Requisitos:** RF-4, CA-3.
- **Commit:** `feat(f1): T-15 pestañas accesibles y copia`
- **Archivos:** `src/lib/code-tabs-client.ts`, `src/components/CodeTabs.astro` (script de cliente).
- **Detalle:** delegación de eventos para clic y teclado (flechas izquierda/derecha, Home, End, Enter/Espacio), roving `tabindex`, actualización de `aria-selected`/`hidden` y foco; copiar con `navigator.clipboard.writeText` leyendo el texto del `<pre><code>` del panel activo y estado accesible («Copiado» anunciado con `aria-live`); fallo de portapapeles manejado sin romper la página. El script se carga una vez por página.
- **Verificación (Docker Compose):** `docker compose run --rm dev npm run check` y `docker compose run --rm build` pasan. Con la página temporal de T-14 (o la integración de T-16): cambiar pestañas con ratón y teclado, verificar foco y `aria-selected`, copiar HTML/CSS/Prompt y comprobar el portapapeles. Eliminar la página temporal si se usó.

### T-16 — `DemoCard.astro`, `CategoryView` y páginas de rutas

- **Owner:** A. **Depende de:** T-06, T-12, T-13, T-14, T-15. **Requisitos:** RF-2, RF-3, RF-4, CA-1, CA-2, CA-3.
- **Commit:** `feat(f1): T-16 DemoCard y páginas`
- **Archivos:** `src/components/DemoCard.astro`, `src/components/CategoryView.astro`, `src/pages/{botones,cards,formularios,fondos,mouse,transiciones}.astro`, `src/pages/demo/[id].astro`.
- **Detalle:**
  - `DemoCard.astro` estático (plan §2.4): escenario con tamaño reservado; para `static`/`visible`, Shadow Root declarativo con estilos de plataforma (`:host`, pausa CSS, tamaño) + `demo.css` inline + `demo.html`; para `heavy` (`heavy: true`, con o sin `canvas: true`), poster con `width`/`height`, botón «Ejecutar», `<template>` inerte y botón «Detener» oculto; atributos `data-demo-mode` y `data-demo-canvas`; cabecera con título, `CostBadge`, `tech`/`tags`, enlace a la alternativa ligera solo si `lightAlternative` existe (D1); `CodeTabs` con las fuentes en bruto (pestaña JS solo si hay `demo.js`); `<script>` que importa `demo-card-client.ts` solo si hay tarjetas con JS (la home no lo incluye).
  - `CategoryView.astro`: lista las demos de la categoría o muestra estado vacío accesible; seis páginas finas que lo usan; `/demo/[id]` con `getStaticPaths()` desde el registro y tarjeta a tamaño completo.
  - Sin lógica de ciclo de vida todavía (se añade en T-17/T-18): los botones pueden existir en el HTML pero sin comportamiento; no romper la accesibilidad.
- **Verificación (Docker Compose):**
  1. `docker compose run --rm build` pasa y `dist/` contiene las seis categorías, `/rendimiento`, `/demo/<id>/index.html` (para T-10/T-11 si ya existen) y `dist/index.html` sin `<script>` (CA-2).
  2. `docker compose up -d dev`: con JavaScript desactivado en el navegador, la demo CSS de ejemplo se ve dentro del escenario (Shadow DOM declarativo) sin afectar al resto de la página; las tarjetas pesadas (si hay fixture) muestran poster y «Ejecutar»; pestañas y copiar funcionan con teclado (T-15); enlace de alternativa ligera correcto; páginas de categoría vacías muestran estado vacío; sin desbordamientos horizontales en móvil. Terminar con `docker compose down`.

## M4 — Ciclo de vida de tarjetas

### T-17 — Controlador cliente de tarjetas (modos `static` y `visible`)

- **Owner:** A. **Depende de:** T-07, T-09, T-16. **Requisitos:** RF-4, RF-5, RF-6, RF-8, RF-9, CA-4.
- **Commit:** `feat(f1): T-17 controlador de tarjetas`
- **Archivos:** `src/lib/demo-card-client.ts`, `src/components/DemoCard.astro` (atributos `data-*` y punto de entrada del script).
- **Detalle:**
  - Un único `IntersectionObserver` compartido y un único listener de `visibilitychange`; estado por tarjeta `idle | mounting | active | paused | destroyed | error`; `data-demo-mode="static|visible|heavy"` y `data-demo-canvas="true|false"`.
  - Inicializa `startDeviceTierMonitor()`, fija `setRafFpsLimit(profile.maxFps)` y actualiza en sitio `ctx.tier`, `ctx.maxFps`, `ctx.dpr`, `ctx.reducedMotion` (D5) y notifica a `raf-loop` cuando cambia el perfil; propaga `reportFrameSample` al frame listener. `raf-loop` es de uso interno de la plataforma (D9).
  - `static`: alterna `data-demo-paused` en el host según viewport/pestaña. `visible`: al entrar en viewport con pestaña visible hace carga diferida con `import()` del `demo.js` de la demo (D11) y `mount(el, ctx)`; al salir o con pestaña oculta llama `pause()` (más `data-demo-paused`); al volver, `resume()`; `destroy()` sigue el orden del plan §2.3 (marcar `destroyed`, abortar `ctx.signal`, `instance.destroy()` con try/catch, limpiar Shadow Root) y nunca llama `pause`/`resume`/`destroy` durante un `mount` pendiente (si se destruye durante el montaje, destruye la instancia resuelta al resolver).
  - Errores de `import()`/`mount()` dejan la tarjeta en `error` con mensaje visible y accesible sin afectar al resto; callbacks de demo protegidos.
  - API de depuración solo en desarrollo: `window.__wcs = { stats(), destroy(id), destroyAll(), raf() }` según plan §2.4.
  - **Notas de integración:**
    1. Llamar a `setRafFpsLimit(profile.maxFps)` al inicializar y en cada notificación de perfil de dispositivo, y actualizar en sitio los campos vivos de `ctx` (`tier`, `maxFps`, `dpr`, `reducedMotion`) (D5).
    2. NO sustituir el frame listener de rAF: `startDeviceTierMonitor()` ya registra `reportFrameSample`; si el controlador necesita su propio listener, debe encadenarlo (`setRafFrameListener`), no reemplazarlo.
    3. `subscribeDeviceProfile` y `subscribeCanvasOwner` no emiten el valor actual al suscribirse: leer `getDeviceProfile()` / `currentCanvasOwner()` para el estado inicial.
- **Verificación (Docker Compose):**
  1. `docker compose run --rm dev npm run check` y `docker compose run --rm build` pasan; en `dist/_astro` no aparece el chunk de `demo.js` referenciado en el HTML inicial de la página de categoría (se carga al hacer scroll).
  2. `docker compose up -d dev`, abrir la categoría con la demo JS de ejemplo (T-11): en Network el chunk de `demo.js` no se descarga hasta acercarse al viewport; al salir del viewport o cambiar de pestaña `__wcs.stats()` muestra `paused` y en DevTools deja de haber frames; al volver se reanuda; `__wcs.raf()` refleja `running`, `subscribers` y `fpsLimit`; `__wcs.destroy(id)` deja la tarjeta en `destroyed` y, tras destruir todas, `__wcs.raf().running === false`; con throttle de CPU y `device-tier` simulado, `ctx.maxFps`/`ctx.tier` cambian en caliente; con `prefers-reduced-motion: reduce`, la demo muestra estado estático. Terminar con `docker compose down`.

### T-18 — Modo `heavy` y `canvas-gate` en tarjetas

- **Owner:** A. **Depende de:** T-08, T-17. **Requisitos:** RF-4, RF-7, RF-8, CA-4.
- **Commit:** `feat(f1): T-18 modo heavy y canvas-gate`
- **Archivos:** `src/lib/demo-card-client.ts`, `src/components/DemoCard.astro`.
- **Detalle:**
  - En `heavy`, el botón «Ejecutar» crea el Shadow Root (adjuntándolo al host o usando el declarativo si existe) y clona dentro el `<template>` inerte, oculta poster y «Ejecutar» e importa/monta `demo.js` con `import()` (D4). Solo si `canvas: true` adquiere el gate con `acquireCanvas(id, onRevoked)` antes de importar/montar; si `canvas: false` no adquiere gate ni muestra overlay «Reanudar». Si el lease vuelve inactivo durante una reentrada, no monta. Muestra «Detener» cuando la instancia está montada.
  - `onRevoked` (solo `canvas: true`): pausa la instancia, marca la tarjeta como pausada por revocación y muestra un botón/overlay accesible «Reanudar»; «Reanudar» readquiere el gate y reanuda; si falla la readquisición, no reanuda.
  - Pausa/reanudación automática por viewport/pestaña: en `canvas: true` solo si conserva el lease activo; en `canvas: false` siempre sin gate. «Detener» y `destroy()` destruyen la instancia, abortan `signal`, liberan el lease si existe y vuelven al estado poster/Ejecutar.
- **Verificación (Docker Compose):**
  1. `docker compose run --rm dev npm run check` y `docker compose run --rm build` pasan.
  2. Crear temporalmente dos demos fixture válidas: una `heavy: true, canvas: true` y otra `heavy: true, canvas: false` (con `demo.js` que exporte `mount`, `demo.html`, `demo.css`, `prompt.txt`, poster); `docker compose build` no aplica, basta `docker compose up dev` con el registro reevaluado. En el navegador: ambas muestran poster y «Ejecutar»; al ejecutar la primera se crea su Shadow Root y se importa su JS; al ejecutar la segunda, la primera pasa a pausada/revocada (overlay «Reanudar») y `__wcs.stats()` muestra `gateOwner` de la segunda; «Reanudar» en la primera revoca a la segunda; «Detener» deja `gateOwner: null` y vuelve al poster; la fixture `canvas: false` se ejecuta sin gate (`gateOwner` no cambia) y no muestra «Reanudar»; destruir durante un `mount` pendiente no deja instancia ni lease activos; recargar con una sola fixture no descarga el JS hasta pulsar «Ejecutar».
  3. Eliminar las fixtures y confirmar que `docker compose run --rm build` pasa y `dist/demo/` ya no las incluye.
  - La verificación final con las demos reales de Fase 1 se completa en T-19.

### T-19 — Integración y verificación de las 2 demos de ejemplo

- **Owner:** A + B (A plataforma, B demos). **Depende de:** T-10, T-11, T-16, T-17, T-18. **Requisitos:** RF-4, RF-5, RF-6, RF-8, RF-9, CA-4.
- **Commit:** `feat(f1): T-19 integración de demos de ejemplo`
- **Archivos:** ajustes menores en `src/demos/**` (solo B), `src/lib/**` y `src/components/**` (solo A); sin cambios de contrato.
- **Detalle:** cerrar cualquier defecto de integración entre las dos demos y el controlador; verificar que ninguna demo importa helpers de plataforma (D9) y que su código mostrado es copiable; comprobar que la demo JS lee el `ctx` vivo en su bucle (D5); comprobar `aria` y foco de botones «Ejecutar»/«Detener»/«Reanudar» si aplica; documentar en la PR los resultados de la checklist CA-4 (no se añade framework de tests en Fase 1).
  - **Nota de integración:** verificar, con el `device-tier` y el `DemoCard` reales, que `ctx.reducedMotion` se actualiza en sitio ANTES de que el `syncLoop()` diferido de la demo de ejemplo lo lea cuando la preferencia del SO vuelve a `no-preference`.
- **Verificación (Docker Compose):**
  1. `docker compose run --rm dev npm run check` y `docker compose run --rm build` pasan.
  2. `docker compose up -d dev`; en la página de categoría con ambas demos: la demo CSS se ve sin JS; la demo JS se monta al entrar en viewport (lazy), se pausa al salir y al ocultar la pestaña, se reanuda al volver, y con `prefers-reduced-motion: reduce` ambas muestran estado estático equivalente; `__wcs.destroyAll()` deja todas las tarjetas en `destroyed` y `__wcs.raf().running === false`; en DevTools (Performance / `getEventListeners` / `__wcs.stats()`) no quedan rAF ni listeners de las demos tras `destroy()`; repetir con `device-tier` degradado (CPU throttling) y comprobar que el perfil y `maxFps` se reflejan en las tarjetas; comprobar que `demo.js` no contiene imports de `src/lib` ni de otra demo (D9).
  3. Con teclado y lector solo por teclado: recorrer pestañas, copiar y enlaces de alternativa ligera sin trampas de foco. Terminar con `docker compose down`.

## M5 — CI y Lighthouse CI

### T-20 — Configuración de Lighthouse CI y presupuesto local

- **Owner:** A. **Depende de:** T-19. **Requisitos:** RF-10, CA-1, CA-2, CA-3.
- **Commit:** `feat(f1): T-20 presupuesto de Lighthouse CI`
- **Archivos:** `lighthouserc.cjs` (y ajustes puntuales en `package.json`/`Dockerfile`/`docker-compose.yml` solo si la ejecución real lo exige).
- **Detalle:** configuración del plan §5.2: `staticDistDir: './dist'`, URLs explícitas (home, 6 categorías, `/rendimiento`, demos descubiertas en `dist/demo/*/index.html`), `numberOfRuns: 3`, `chromeFlags` para contenedor, `assertMatrix` con umbrales LCP 1800 ms, CLS 0.02, TBT 150 ms, accesibilidad 1, JS home 30 720 bytes (patrón solo home) y 122 880 bytes para el resto, `aggregationMethod: 'median'` y nivel `error`; `upload.target: 'filesystem'` en `./.lighthouseci/reports`. No se relajan umbrales de la constitución: si una URL falla, se corrige rendimiento o accesibilidad. LHCI en modo navegación solo aserta los presupuestos automatizables (LCP, CLS, TBT, JS y accesibilidad); INP, long tasks de interacción y FPS quedan fuera y se cubren con la checklist manual de T-25/plan §5.4 (D7, D13). `resource-summary:script:size` se acepta como comprobación del presupuesto «gzip» (1 KB = 1024 bytes).
  - **Nota (Dockerfile):** el target `lighthouse` del `Dockerfile` todavía no hace `COPY lighthouserc.cjs` (el archivo lo monta `docker-compose.yml` en `/app/lighthouserc.cjs:ro`); añadir el `COPY` cuando exista el archivo y verificar que el montaje funciona en Windows.
- **Verificación (Docker Compose):**
  1. `docker compose run --rm build` y después `docker compose --profile lighthouse run --rm lighthouse`: sale con código 0; en `./.lighthouseci/reports/` hay informes de todas las URLs auditadas (10 con las dos demos) y la home muestra 0 KB de script.
  2. Prueba de fallo: bajar temporalmente el umbral de `resource-summary:script:size` de la home por debajo del valor real (o forzar un fallo de aserción equivalente), ejecutar de nuevo el servicio `lighthouse` y confirmar código distinto de 0 y el mensaje de la aserción; revertir el cambio y confirmar verde.
  3. Confirmar en los informes que LCP, CLS, TBT y accesibilidad cumplen en todas las URLs y que INP, long tasks de interacción y FPS quedan fuera de LHCI y cubiertos por la checklist manual de T-25 (D7, D13).

### T-21 — Workflow de GitHub Actions

- **Owner:** A. **Depende de:** T-20; el propietario debe crear el repositorio remoto en GitHub y subir `main` antes de verificar. **Requisitos:** RF-10, CA-7.
- **Commit:** `feat(f1): T-21 pipeline de CI`
- **Archivos:** `.github/workflows/ci.yml`.
- **Detalle:** disparadores `push` a `main` y `pull_request`; `permissions: contents: read`; `concurrency` por ref con cancelación; `ubuntu-latest`; pasos: `actions/checkout@7.0.1`, `docker compose build dev build lighthouse`, `docker compose run --rm dev npm run check`, `docker compose run --rm build`, `docker compose --profile lighthouse run --rm lighthouse`, `actions/upload-artifact@7.0.2` con `.lighthouseci/reports/` en `if: always()`. Sin `setup-node` ni Node del host. Recomendación al propietario: proteger `main` exigiendo el check de CI.
- **Verificación (Docker Compose no aplica al runner; se valida el mismo comando en CI):** hacer push a una rama/PR y a `main`; el workflow se ejecuta en verde, todos los pasos usan Docker Compose y el artefacto de informes se publica; un PR con un fallo provocado de aserción (o el fallo ya validado en T-20) hace fallar el job. Comprobar que no se usa ninguna acción de setup de Node.

## M6 — Despliegue, documentación y salida

### T-22 — Conexión y despliegue en Cloudflare Pages

- **Owner:** A + propietario (pasos manuales en dashboards). **Depende de:** T-21. **Requisitos:** RF-11, CA-7.
- **Commit:** `chore(f1): T-22 despliegue en Cloudflare Pages`
- **Archivos:** ninguno en el repositorio (configuración en GitHub y Cloudflare); opcionalmente `site` en `astro.config.ts` cuando el propietario confirme la URL.
- **Detalle:** Git integration en Cloudflare Pages (D10): repo de GitHub, nombre del proyecto `web-components-showcase`, rama de producción `main`, root `/`, build `npm run build`, salida `dist`, variable `NODE_VERSION=22.23.4` (además de `.nvmrc`), plan Free. Alternativa GitHub Actions + Wrangler descartada (requiere secretos y mantenimiento, ver plan §6). No se versionan credenciales.
- **Verificación (Docker Compose):** tras el primer deploy, `docker compose --profile tools run --rm install node -e "fetch('https://web-components-showcase.pages.dev/').then(r=>{console.log(r.status); process.exit(r.ok?0:1)})"` devuelve `200` y código 0; comprobar una ruta de categoría y `/rendimiento`; un push a `main` dispara un nuevo deploy de producción y un PR genera preview (opcional si el plan lo permite en la cuenta).

### T-23 — README de desarrollo y despliegue

- **Owner:** A. **Depende de:** T-20, T-22. **Requisitos:** RF-11.
- **Commit:** `docs(f1): T-23 documentación de desarrollo y despliegue`
- **Archivos:** `README.md`.
- **Detalle:** actualizar comandos para que coincidan con el plan: `docker compose up dev`, `docker compose run --rm build`, `docker compose --profile lighthouse run --rm lighthouse` (D12), bootstrap del lockfile con `docker compose --profile tools run --rm install`, sincronización de `node_modules` al cambiar el lockfile, requisitos (Docker Desktop, sin Node en el host), estructura de demo y convenciones de archivos (D3), sección de Cloudflare Pages (proyecto `web-components-showcase`, `NODE_VERSION=22.23.4`, rama `main`, build/salida; D10) y limitaciones conocidas de LHCI con checklist manual de T-25/plan §5.4 (D7, D13).
- **Verificación (Docker Compose):** cada comando de la sección de desarrollo se ejecuta tal cual desde una copia limpia del repo (salvo `up dev`, que se comprueba y se detiene) y funciona sin Node en el host; el README no menciona comandos con Node/npm fuera de Docker salvo los de Cloudflare Pages.

### T-24 — Puerta de salida Fase 1 (CA-1 a CA-8)

- **Owner:** A + B. **Depende de:** todas (incluida T-25). **Requisitos:** RF-1…RF-11, CA-1…CA-8.
- **Commit:** `chore(f1): T-24 verificación de la puerta de salida`
- **Archivos:** ninguno nuevo; evidencia en la PR/issue de cierre (y correcciones puntuales si la verificación lo exige).
- **Detalle y verificación (Docker Compose + CI + URL pública + DevTools MCP):**
  1. `docker compose run --rm build` y `docker compose run --rm dev npm run check` pasan en limpio.
  2. CA-1, CA-2 y CA-3: `docker compose --profile lighthouse run --rm lighthouse` verde; informes en `.lighthouseci/reports/` con LCP/CLS/TBT dentro de umbral, home con 0 KB de script (≤ 30 KB gzip), accesibilidad 100 en home y categorías (y resto de URLs); `dist/index.html` sin `<script>`.
  3. CA-4: checklist manual en DevTools de T-19 firmada por A y B (pausa fuera de viewport y con pestaña oculta, `destroy()` sin rAF/listeners, reduced motion en ambas demos, demos autocontenidas sin imports de plataforma, `ctx` vivo, `lightAlternative` y alternativa ligera si existe).
  4. CA-5: repetir una vez las pruebas de `meta.json` inválido de T-06 (incluida `canvas: true` con `heavy: false`) y confirmar fallo claro del build; restaurar y reconstruir.
  5. CA-6: confirmar en un entorno Windows sin Node en el host que `docker compose up dev` sirve en `http://localhost:4321` con HMR/polling.
  6. CA-7: workflow de CI en verde en el último commit de `main` y URL pública de Cloudflare Pages (`https://web-components-showcase.pages.dev`) accesible (fetch 200 desde contenedor).
  7. CA-8: revisar la checklist manual de T-25 (INP <= 100 ms, long tasks de interacción < 50 ms, FPS >= 55 en equipo medio y >= 30 con degradación, CPU throttling 4x/6x) firmada por A y B; cualquier fallo se corrige antes de cerrar.
  - **Solo cuando los 8 criterios estén verificados se abre `specs/02-css-demos/`.**

### T-25 — Checklist manual de rendimiento (INP, long tasks de interacción y FPS)

- **Owner:** A + B. **Depende de:** T-19. **Requisitos:** RF-10, CA-8.
- **Commit:** `perf(f1): T-25 checklist manual de rendimiento`
- **Archivos:** ninguno nuevo; evidencia (fecha, commit, equipo, condiciones de throttling y valores) en la PR/issue de cierre.
- **Detalle:** ejecutar la checklist del plan §5.4 con Chrome DevTools MCP sobre `docker compose up dev`: trazas de rendimiento con CPU throttling 4x y 6x; INP <= 100 ms; sin long tasks >= 50 ms durante la interacción; FPS >= 55 en equipo medio y >= 30 con degradación en gama baja; comportamiento con `prefers-reduced-motion: reduce`; sin rAF residuales al salir del viewport o con la pestaña oculta. Registrar resultados y corregir incumplimientos. Posible job de Lighthouse user-flow en fase posterior (D7, D13).
- **Verificación (Docker Compose):** `docker compose run --rm dev npm run check` y `docker compose run --rm build` pasan; `docker compose up -d dev`; con Chrome DevTools MCP se completan los pasos de §5.4 y la evidencia queda adjunta en la PR; `docker compose down`.
