# Plan Fase 1: Fundación

- Estado: propuesta actualizada con las decisiones D1–D14 (spec aprobada).
- Depende de: `specs/00-constitution.md` y `specs/01-foundation/spec.md`.
- Tareas: `specs/01-foundation/tasks.md`.
- Este documento aplica las decisiones D1–D14; las preguntas resueltas están en la sección 9.

## 1. Versiones verificadas y dependencias

Las versiones se consultaron el 19 de diciembre de 2026 con Context7 y se contrastaron con el registro de npm, Docker Hub y las releases de GitHub. Cuando Context7 no tenía indexado el parche exacto, se indica qué documentación sirvió.

| Componente | Versión verificada | Papel | Fuente de verificación |
|---|---|---|---|
| Node.js | `22.23.4` (mínimo de Astro 7) | Runtime de dev, build y CI | Context7 `/withastro/docs` (requisito de versión y guía de actualización a v7); `astro@7.5.2` declara `engines.node >=22.23.4`; etiquetas `node:22.23.4-alpine` y `node:22.23.4-bookworm-slim` existentes en Docker Hub |
| Astro | `7.5.2` | Framework de sitio estático | Context7 `/withastro/docs` (referencia de configuración, `import.meta.glob`, scripts de cliente, content collections, `astro/zod`, guía v7); npm `dist-tags.latest` |
| Shiki | `4.6.1` | Resaltado de código en build | Context7 `/withastro/docs` (`<Code />`, `shikiConfig`); Context7 `/shikijs/shiki` (docs v4.6.0, la más cercana indexada); npm; `astro@7.5.2` depende de `shiki ^4.6.1` |
| Vite | `8.4.4` | Servidor de desarrollo, bundler y `import.meta.glob` | Context7 `/vitejs/vite` (`server.watch.usePolling`, `import.meta.glob` con `query: '?raw'`); npm; `astro@7.5.2` depende de `vite ^8.4.2` |
| `@lhci/cli` | `0.18.0` | Auditorías de CI | Context7 `/googlechrome/lighthouse-ci` (documentación v0.18.0: `autorun`, `staticDistDir`, `assertMatrix`, `aggregationMethod`, `chromeFlags`, upload); npm |
| Lighthouse | `13.9.0` | Motor de auditoría (dependencia exacta de `@lhci/cli@0.18.0`) | npm; código fuente publicado de `lighthouse@13.9.0` para comprobar auditorías y modos soportados |
| TypeScript | `6.0.3` | Comprobación de tipos en desarrollo y CI | npm; `@astrojs/check@0.9.12` declara peer `typescript ^5.0.0 \|\| ^6.0.0` (la última estable, `7.1.2`, todavía no es compatible) |
| `@astrojs/check` | `0.9.12` | `astro check` | npm; Context7 `/withastro/docs` |
| Zod | `4.6.7` | Validación de `meta.json` | Context7 `/withastro/docs` (`astro/zod` reexporta Zod 4 y no requiere instalar Zod); dependencia de `astro@7.5.2` |
| `actions/checkout` | `7.0.1` | Workflow de CI | GitHub Releases API (no Context7) |
| `actions/upload-artifact` | `7.0.2` | Publicar informes de Lighthouse en CI | GitHub Releases API (no Context7) |
| Docker Compose | funcionalidades verificadas; versión del host no fijada | Entorno oficial | Context7 `/docker/compose` (perfiles, volúmenes con nombre, `ports`, `run`); Docker Desktop actual es prerequisito |
| Cloudflare Pages | plan gratuito: 500 builds/mes, 1 build concurrente, timeout 20 min, 20 000 archivos; Node por defecto 18.17.1, sobreescribible con `NODE_VERSION` o `.nvmrc` | Hosting | Context7 `/websites/developers_cloudflare_pages` (límites, build image, Git integration) |

Notas de verificación:

- Context7 no tenía indexada la versión exacta `7.5.2` de Astro y sirvió la documentación actual, que ya incluye la guía de actualización a v7. El número exacto se tomó de npm.
- Context7 sirvió la documentación de Shiki v4.6.0 (la más cercana a 4.6.1) y la de Lighthouse actual; las auditorías concretas de Lighthouse se comprobaron en el código fuente de `lighthouse@13.9.0`.
- No se añade React ni otro framework de UI. Las directivas de isla de Astro solo aplican a componentes de framework; usarlas obligaría a enviar un runtime de framework para una tarjeta que puede resolverse con carga diferida mediante un controlador propio con `IntersectionObserver` e `import()` dinámico (D11). El diseño se describe en la sección 2.4.

### Dependencias y coste

Todas las dependencias directas son de desarrollo/build; **ninguna se envía al cliente como librería**. El JavaScript de cliente será código propio (controlador de tarjetas, pestañas y copia).

| Dependencia | Tipo | Licencia | Peso en cliente | Por qué no basta CSS/WAAPI |
|---|---|---|---|---|
| `astro` | dependencia | MIT | 0 KB de runtime de framework; solo el JS propio generado | Generación estática, enrutado, `import.meta.glob`, `<Code />` e islas |
| `shiki` (transitiva de Astro) | build | MIT | 0 KB | Resaltado fiable en build sin JS de resaltado en el navegador |
| `vite` (transitiva de Astro) | build/dev | MIT | 0 KB | Servidor de desarrollo, HMR y chunks diferidos |
| `zod` (vía `astro/zod`) | build | MIT | 0 KB | Validación declarativa del esquema de `meta.json` |
| `typescript` | dev | Apache-2.0 | 0 KB | Tipado del contrato y de la plataforma; no afecta a las animaciones |
| `@astrojs/check` | dev | MIT | 0 KB | Comprobación de `.astro` y TypeScript en CI |
| `@lhci/cli` | dev | Apache-2.0 | 0 KB | Auditoría de presupuesto en CI; no existe alternativa CSS/WAAPI para medir LCP/CLS/TBT |

## 2. Arquitectura

### 2.1 Estructura de carpetas

```text
.
├── .dockerignore
├── .gitattributes
├── .github/workflows/ci.yml
├── .nvmrc                         # 22.23.4 (también lo lee Cloudflare Pages)
├── Dockerfile                     # targets: app (Alpine) y lighthouse (Debian slim)
├── docker-compose.yml
├── docker/entrypoint.sh           # sincroniza node_modules si cambia package-lock.json
├── lighthouserc.cjs
├── package.json
├── package-lock.json
├── tsconfig.json
├── astro.config.ts
├── public/favicon.svg
├── specs/
└── src/
    ├── components/
    │   ├── Nav.astro
    │   ├── CostBadge.astro
    │   ├── CodeTabs.astro
    │   ├── DemoCard.astro
    │   └── CategoryView.astro
    ├── layouts/BaseLayout.astro
    ├── pages/
    │   ├── index.astro
    │   ├── botones.astro
    │   ├── cards.astro
    │   ├── formularios.astro
    │   ├── fondos.astro
    │   ├── mouse.astro
    │   ├── transiciones.astro
    │   ├── rendimiento.astro
    │   └── demo/[id].astro
    ├── demos/<category>/<id>/
    │   ├── meta.json
    │   ├── demo.html                # fragmento HTML del preview
    │   ├── demo.css                 # CSS aislado dentro del Shadow DOM
    │   ├── demo.js                  # opcional; obligatorio si requiresJs = true
    │   ├── prompt.txt
    │   ├── poster.(svg|webp|avif|png|jpg|jpeg)
    │   └── preview.webm             # opcional en Fase 1
    ├── lib/
    │   ├── demo-contract.ts         # tipos del contrato (spec §4)
    │   ├── demo-schema.ts           # esquema Zod y validación cruzada pura
    │   ├── demo-registry.ts         # registro generado en build; solo servidor/build
    │   ├── demo-card-client.ts      # ciclo de vida de tarjetas; solo cliente
    │   ├── code-tabs-client.ts      # pestañas y copiar; solo cliente
    │   ├── device-tier.ts
    │   ├── raf-loop.ts
    │   └── canvas-gate.ts
    └── styles/global.css
```

Reglas de dependencia:

- `demo-contract.ts` solo contiene tipos e interfaces; lo importan las librerías de plataforma. Las demos no importan helpers de plataforma (D9).
- `demo-schema.ts` y `demo-registry.ts` son código de build/servidor. Ningún módulo cliente los importa.
- `demo-card-client.ts` no importa el registro ni el código fuente de las demos. Recibe únicamente `data-demo-id`, `data-demo-mode`, `data-demo-canvas` y los botones del DOM; los módulos de demo se cargan con un `import.meta.glob` perezoso propio.
- Una demo nunca importa otra demo ni helpers de plataforma (`raf-loop`, `device-tier`, `canvas-gate`): las demos son autocontenidas y su código es copiable tal cual (D9). Usan su propio `requestAnimationFrame` con limpieza y obedecen `pause()`/`resume()`/`destroy()` y el `ctx` vivo.

### 2.2 Registro de demos generado en build

El registro se construye con `import.meta.glob` de Vite (verificado en Context7 `/vitejs/vite` y `/withastro/docs`), no con content collections. Se descartó `src/content.config.ts` + `glob()` porque la validación de `lightAlternative` es cruzada entre entradas y las demos necesitan además fuentes en bruto y URLs de assets; con `import.meta.glob` todo sale de una única fuente y se actualiza con HMR.

Patrones (los argumentos de `import.meta.glob` deben ser literales):

```ts
// src/lib/demo-registry.ts (constantes de módulo)
const metaModules = import.meta.glob('/src/demos/*/*/meta.json', {
  eager: true,
  import: 'default',
}); // clave: /src/demos/<category>/<id>/meta.json → objeto JSON

const rawFiles = import.meta.glob('/src/demos/*/*/*.{html,css,js,txt}', {
  eager: true,
  query: '?raw',
  import: 'default',
}); // clave: ruta del archivo → string con el contenido

const assetUrls = import.meta.glob(
  '/src/demos/*/*/*.{svg,webp,avif,png,jpg,jpeg,webm,mp4}',
  { eager: true, query: '?url', import: 'default' },
); // clave: ruta del archivo → URL emitida por Vite

const runtimeModules = import.meta.glob('/src/demos/*/*/demo.js');
// solo se usan las claves para comprobar existencia; no se importa nada aquí
```

Flujo:

1. Cada clave de `metaModules` se descompone en `category` e `id` de carpeta; se parsea el JSON (un JSON mal formado se captura y se convierte en error de validación, no en una excepción sin contexto).
2. `demo-schema.ts` valida cada entrada con Zod (`astro/zod`) y después ejecuta las comprobaciones cruzadas y de archivos.
3. Los errores se acumulan y, si hay al menos uno, el módulo lanza `DemoRegistryError` en su carga con un mensaje multilínea ordenado por archivo, por ejemplo:

   ```text
   [demo-registry] 2 error(es) en src/demos:
   - src/demos/botones/button-ripple/meta.json: lightAlternative "button-fill-hover" no existe.
   - src/demos/fondos/aurora/meta.json: falta el archivo referenciado en preview.poster ("poster.webp").
   ```

4. Como las seis páginas de categoría, `/demo/[id]` y la home importan el registro, Vite evalúa el módulo durante `astro build`. Un lanzamiento en la carga del módulo hace que `astro build` termine con código distinto de 0 y que el mensaje aparezca en la salida (CA-5). En `astro dev`, Vite muestra el error y reevalúa al corregir el `meta.json`.
5. Si la validación pasa, el registro exporta:

```ts
export interface DemoEntry {
  id: string;
  title: string;
  category: DemoCategory;
  meta: DemoMeta;                 // objeto ya validado y normalizado
  href: string;                   // `/demo/<id>/`
  source: { html: string; css: string; js?: string; prompt: string };
  assets: { poster: string; video?: string };
}

export const demos: readonly DemoEntry[];              // orden estable por categoría y título
export function getDemo(id: string): DemoEntry | undefined;
export function getDemosByCategory(category: DemoCategory): readonly DemoEntry[];
export function getDemoIds(): readonly string[];
```

Validaciones (además de los tipos del esquema):

| Regla | Motivo |
|---|---|
| `id` cumple `^[a-z0-9]+(-[a-z0-9]+)*$`, coincide con la carpeta `<id>` y es único en todo el registro | URLs estables y sin colisiones |
| `category` coincide con la carpeta `<category>` y pertenece a las seis categorías válidas | Consistencia del registro |
| `demo.html`, `demo.css`, `prompt.txt` y el `preview.poster` referenciado existen (convención D3) | Evita tarjetas rotas en build |
| `demo.js` existe si y solo si `requiresJs` es `true` | Coherencia entre metadatos y módulo |
| `heavy: true` exige `requiresJs: true` | Una demo pesada siempre tiene ejecución diferida (`demo.js`) que cargar (D14) |
| `canvas: true` exige `heavy: true`; solo las demos `canvas: true` pueden usar canvas/WebGL y pasar por `canvas-gate` | D2; `heavy: true` sin `canvas` es carga diferida sin canvas |
| `preview.video`, si está presente, existe | Enlace de preview válido |
| `lightAlternative`, si está presente y no es `null`, existe, no es el propio `id` y no se apunta a sí mismo | RF-3, CA-5 y D1 |
| Los archivos referenciados son rutas relativas simples dentro de la carpeta de la demo (sin `..` ni rutas absolutas) | Seguridad y portabilidad |

### 2.3 Contrato de demos y semántica de ejecución

`src/lib/demo-contract.ts` replica exactamente la sección 4 de la spec: `DeviceTier`, `DemoContext`, `DemoInstance` y `MountDemo`. No se añaden propiedades al contrato. La semántica que la plataforma garantiza es:

- **`el`** es el contenedor `[data-demo-mount]` dentro del Shadow Root abierto de la tarjeta, no el host. La demo puede consultar y modificar su subárbol; no debe asumir nada del CSS de la página.
- **`mount`** puede ser síncrono o devolver una promesa. Si la tarjeta se destruye mientras la promesa está pendiente, la instancia resuelta se destruye inmediatamente y nunca se llama a `pause()`/`resume()` sobre ella.
- **`ctx` es un objeto vivo**: la plataforma lo crea al montar y actualiza en sitio `tier`, `maxFps`, `dpr` y `reducedMotion` cuando cambia el perfil de dispositivo. Las demos que adapten su carga en caliente deben leer esos campos dentro de su bucle (por ejemplo, para reducir partículas), no solo una vez en `mount`. No se añaden callbacks ni miembros nuevos al contrato (D5). El límite de FPS se aplica además de forma global en `raf-loop`.
- **`ctx.signal`** se aborta siempre en `destroy()`. Las demos pueden registrar listeners con `{ signal: ctx.signal }` y aun así deben limpiar en `destroy()` lo que no se pueda atar al signal (rAF, temporizadores, observers, canvas/WebGL).
- **`pause()`** detiene la animación o el trabajo continuo sin destruir el DOM ni el estado; debe ser idempotente y no programar más frames mientras está pausada.
- **`resume()`** reanuda desde el estado conservado; la plataforma solo lo llama sobre una instancia montada y pausada, pero la demo debe hacerlo idempotente.
- **`destroy()`** cancela rAF, temporizadores, observers y listeners, libera recursos de canvas/WebGL y es idempotente. Después no se vuelve a llamar a `pause()` ni `resume()`.
- **Demos CSS puras** (`requiresJs: false`) no exportan `mount`; su preview es HTML + CSS estático.
- **Demos autocontenidas (D9):** ninguna demo importa helpers de plataforma (`raf-loop`, `device-tier`, `canvas-gate`); usa su propio `requestAnimationFrame` con limpieza y cumple `pause()`/`resume()`/`destroy()` y el `ctx` vivo.

Secuencia de `destroy()` en la plataforma, tolerante a errores:

1. Marcar la tarjeta como `destroyed` e ignorar eventos posteriores.
2. Abortar `ctx.signal`.
3. Llamar a `instance.destroy()` dentro de `try/catch` (un error se registra, pero no impide la limpieza).
4. Liberar el lease de `canvas-gate` si lo tuviera.
5. Vaciar el Shadow Root y soltar referencias.

### 2.4 `DemoCard`: preview aislado, carga diferida y pausa

`DemoCard.astro` es un componente de servidor. No usa directivas de isla de Astro; incluye un `<script>` sin atributos que importa `demo-card-client.ts`, y Astro lo empaqueta una sola vez por página aunque haya varias tarjetas.

Estructura de una tarjeta:

```html
<article data-demo-card data-demo-id="<id>" data-demo-mode="static|visible|heavy" data-demo-canvas="true|false">
  <!-- Escenario de tamaño fijo (aspect-ratio reservado: sin CLS) -->
  <div class="demo-stage">
    <!-- static / visible: Shadow Root declarativo ya renderizado en el HTML -->
    <template shadowrootmode="open">
      <style is:inline data-platform>/* :host, tamaño, pausa CSS */</style>
      <style is:inline set:html={demo.source.css}></style>
      <div data-demo-mount set:html={demo.source.html}></div>
    </template>

    <!-- heavy: poster + botón; el Shadow Root no se crea hasta pulsar "Ejecutar" -->
    <img data-demo-poster src={demo.assets.poster} width="..." height="..." alt="..." />
    <button type="button" data-demo-run>Ejecutar</button>
    <template data-demo-template>
      <style is:inline data-platform>/* :host, tamaño, pausa CSS */</style>
      <style is:inline set:html={demo.source.css}></style>
      <div data-demo-mount set:html={demo.source.html}></div>
    </template>
  </div>

  <header><!-- título, CostBadge, tags, enlace a lightAlternative si existe --></header>
  <CodeTabs tabs={...} demoId={demo.id} />
</article>
```

Decisiones:

- **Aislamiento con Shadow DOM.** El HTML y el CSS de cada demo viven en un Shadow Root abierto. Así el CSS de la demo no se filtra a la página, el CSS del sitio no entra en la demo y el fragmento mostrado en las pestañas es el mismo que se ejecuta. En tarjetas `static`/`visible` el Shadow Root es declarativo (`shadowrootmode="open"`), por lo que el preview se ve sin JavaScript. En tarjetas `heavy` el contenido está en un `<template>` inerte y solo se clona dentro de un Shadow Root al pulsar "Ejecutar".
- **Los `<style>` de demo se inyectan con `is:inline` + `set:html`** para que Astro no los procese, no los ámbitos ni los extraiga a la hoja global.
- **Pausa de animaciones CSS.** El `<style data-platform>` inyectado dentro de cada Shadow Root incluye una regla con `:host([data-demo-paused])` que aplica `animation-play-state: paused !important` a los descendientes (incluidos `::before`/`::after`). El controlador pone o quita `data-demo-paused` en el host según visibilidad de pestaña y viewport, de modo que también las animaciones CSS continuas se pausan fuera de pantalla (constitución §4) sin que la demo tenga que saberlo.
- **Reduced motion.** `global.css` define `--reduced-motion: 0` en `:root` y `--reduced-motion: 1` dentro de `@media (prefers-reduced-motion: reduce)`. La variable hereda a través del Shadow DOM. Cada demo CSS incluye su estado estático bajo esa media query (y puede usar `var(--reduced-motion, 0)` si lo necesita). En JS, `ctx.reducedMotion` refleja `matchMedia('(prefers-reduced-motion: reduce)')`.
- **`CodeTabs` es estático en build.** Recibe las fuentes en bruto desde el registro (solo en el frontmatter de Astro) y renderiza cada panel con `<Code code={...} lang="html|css|js|text" theme="github-dark" />` de `astro:components` (Shiki en build). Las pestañas y el botón "Copiar" son un módulo pequeño (`code-tabs-client.ts`): roles ARIA `tablist`/`tab`/`tabpanel`, navegación con flechas/Home/End, paneles ocultos con `hidden` y copia desde el `textContent` del `<pre><code>` (sin duplicar el código en atributos). No se envía Shiki al cliente. Incluso en demos `heavy`, las pestañas son HTML estático resaltado en build; el módulo `demo.js` se carga bajo demanda con `import()` (D4).
- **Pestañas visibles.** Se muestran HTML, CSS y Prompt siempre; la pestaña JS solo si existe `demo.js` (D3).
- **Canvas y `canvas-gate` (D2).** Solo las demos con `canvas: true` (que implican `heavy: true`) usan canvas/WebGL y solicitan turno en `canvas-gate` al pulsar "Ejecutar"; una demo `heavy: true` con `canvas: false` tiene carga diferida con poster/"Ejecutar" pero no usa canvas ni toca el gate.
- **CLS.** El escenario tiene `aspect-ratio` y tamaño reservado; el poster lleva `width`/`height`; las fuentes son del sistema (sin peticiones de fuentes ni `font-display` que provoque salto); los paneles de código usan `overflow: auto` y no cambian la altura del escenario.

El `<script>` de `CodeTabs` y el de `DemoCard` se deduplican por Astro; la home no incluye ninguno de los dos.

#### Controlador cliente (`demo-card-client.ts`)

Responsabilidades:

- Crear un único `IntersectionObserver` compartido por página para todos los hosts `[data-demo-card]` y un único listener de `visibilitychange`.
- Mantener por tarjeta: `mode` (`static` | `visible` | `heavy`), `canvas` (`data-demo-canvas`), estado de lifecycle (`idle`, `mounting`, `active`, `paused`, `destroyed`, `error`), `intersecting`, `visible` (pestaña), `instance`, `ctx`, `AbortController`, `lease` de canvas (solo si `canvas: true`) y si el usuario pidió ejecutar.
- Inicializar `device-tier` y enlazar el cambio de perfil con todas las tarjetas: actualizar `ctx` en sitio, ajustar `raf-loop` y notificar/actualizar estados.
- Cargar el módulo de demo bajo demanda con un mapa perezoso propio:

  ```ts
  const demoModules = import.meta.glob<{ mount?: MountDemo }>('/src/demos/*/*/demo.js');
  // en el momento de montar: await demoModules[`/src/demos/${category}/${id}/demo.js`]()
  ```

  Vite genera un chunk por demo; ninguno se descarga hasta que la tarjeta lo necesita.

Comportamiento por modo:

| Modo | Montaje | Pausa | Reanudación | Destrucción |
|---|---|---|---|---|
| `static` (CSS pura) | Nunca hay módulo | `data-demo-paused` si sale del viewport o se oculta la pestaña | Se quita `data-demo-paused` | `destroyDemo(id)` / `destroyAll()` |
| `visible` (`requiresJs` y `heavy: false`) | Al entrar en viewport con pestaña visible: `import()` + `mount()` | Al salir del viewport o con `visibilitychange` oculta: `instance.pause()` + `data-demo-paused` | Al volver a ser visible y con pestaña visible: `instance.resume()` | `destroyDemo(id)` / `destroyAll()` |
| `heavy` + `canvas: false` | Solo tras pulsar "Ejecutar": construye el Shadow Root desde el `<template>` e importa y monta | Fuera de viewport o pestaña oculta: `instance.pause()` | Automática al volver a ser visible y con pestaña visible: `instance.resume()` | Botón "Detener", `destroyDemo(id)` o `destroyAll()`: destruye y vuelve al poster (sin gate) |
| `heavy` + `canvas: true` | Solo tras pulsar "Ejecutar": adquiere el gate, construye el Shadow Root desde el `<template>` e importa y monta | Fuera de viewport o pestaña oculta: `instance.pause()`; si otra tarjeta le arrebata el gate: `pause()` y overlay "Reanudar" | Automática al volver si conserva el gate; tras arrebato, solo al pulsar "Reanudar" (readquiere el gate) | Botón "Detener", `destroyDemo(id)` o `destroyAll()`: destruye, libera gate y vuelve al poster |

Detalles de la máquina de estados:

- `pause()`/`resume()`/`destroy()` nunca se ejecutan mientras `mount()` está pendiente. Si el estado cambia durante el montaje, al resolver se aplica el estado deseado o se destruye de inmediato.
- Errores de `import()` o `mount()` dejan la tarjeta en `error` con un mensaje visible y accesible; el resto de tarjetas sigue funcionando.
- En `heavy`, el botón "Ejecutar" crea el Shadow Root e importa `demo.js` con `import()` (D4). Solo si `canvas: true`, antes de crear el Shadow Root adquiere el gate con `acquireCanvas(id, onRevoked)`; si el lease vuelve inactivo (otra tarjeta adquirió el gate durante una reentrada), no se monta. En `heavy` con `canvas: false` no se adquiere gate ni se muestra "Reanudar". El botón "Detener" solo se muestra cuando la demo ya está montada.
- Un fallo dentro de un callback de una demo no rompe el controlador: se captura y se registra.
- API de depuración solo en desarrollo (`import.meta.env.DEV`, eliminada del bundle de producción):

  ```ts
  window.__wcs = {
    stats(): Array<{ id: string; state: string; gateOwner: string | null }>;
    destroy(id: string): void;
    destroyAll(): void;
    raf(): { running: boolean; subscribers: number; fpsLimit: 30 | 60 };
  };
  ```

  Se usa para CA-4 y para verificar `canvas-gate` sin añadir demos extra.

### 2.5 Páginas

- `/` (home): layout, navegación y enlaces a las seis categorías. No renderiza `DemoCard` ni scripts propios; el JS inicial de la home en Fase 1 es 0 KB (muy por debajo de 30 KB). Importa el registro solo para validar en build.
- Seis páginas de categoría: cada una es un archivo fino que usa `CategoryView.astro` con su categoría; lista las `DemoCard` de esa categoría ordenadas por título y muestra un estado vacío si no hay demos.
- `/rendimiento`: solo título y descripción (contenido completo en fases posteriores).
- `/demo/[id]`: `getStaticPaths()` desde el registro; muestra una `DemoCard` a tamaño completo. Un id inexistente no se genera (404 estático de Cloudflare Pages).
- `BaseLayout.astro`: `<html lang="es">`, metadatos, enlace "Saltar al contenido", `<Nav>`, `<main>` y pie; sin fuentes externas ni scripts globales.
- `Nav.astro`: enlaces a las seis categorías y a `/rendimiento`, con foco visible y `aria-current` en la ruta activa.

## 3. Librerías de plataforma

Todas son módulos TypeScript sin dependencias externas, seguros de importar en build (no tocan `window`/`document` a nivel de módulo) y sin estado global salvo el singleton interno de cada una.

### 3.1 `lib/raf-loop.ts`

**Responsabilidad:** un único `requestAnimationFrame` para todos los suscriptores de la página, con límite de FPS global y por suscripción, y suspensión cuando la pestaña está oculta.

```ts
export type RafCallback = (timeMs: number, deltaMs: number) => void;
export interface RafSubscription { readonly active: boolean; unsubscribe(): void; }

export function subscribeRaf(
  callback: RafCallback,
  options?: { maxFps?: 30 | 60 },
): RafSubscription;

export function setRafFpsLimit(limit: 30 | 60): void;      // límite global; por defecto 60
export function setRafFrameListener(listener: ((deltaMs: number) => void) | null): void;
export function getRafSnapshot(): { running: boolean; subscribers: number; fpsLimit: 30 | 60 };
```

- **Un solo rAF:** se programa al añadir el primer suscriptor y se cancela al quitar el último. `setRafFrameListener` (uso interno de `device-tier`) observa los frames sin mantener el bucle vivo por sí solo.
- **Límite de FPS:** el límite efectivo de cada suscriptor es `min(límiteGlobal, maxFps de la suscripción)`. Se permite un margen de 1 ms para que un panel de 60 Hz no pierda frames alternos por jitter (a 30 FPS se ejecuta cada ~33 ms). Cambiar el límite global se aplica en el siguiente frame.
- **Tiempo:** `timeMs` es la marca de `requestAnimationFrame`; `deltaMs` es el tiempo real desde la última invocación de ese suscriptor, acotado a `[0, 100]` ms. La primera invocación recibe `deltaMs = 0`.
- **Visibilidad:** si `document.hidden` pasa a `true`, se cancela el rAF sin borrar suscriptores; al volver a visible se reprograma y se reinician las marcas de tiempo para no emitir un delta gigante. Si no hay suscriptores, no hay listener ni rAF.
- **Errores:** si un callback lanza, se elimina su suscripción y se registra el error; los demás callbacks del frame se ejecutan igualmente.
- **Mutaciones durante el frame:** iterar sobre una copia; desuscribirse dentro del callback es seguro; una suscripción nueva empieza en el siguiente frame; un callback no se invoca dos veces en el mismo frame.
- **Entorno:** si `document` no existe (SSR/build), `subscribeRaf` devuelve una suscripción inerte y `getRafSnapshot()` devuelve `running: false`.
- **Uso (D9):** solo la plataforma: `device-tier` (micro-benchmark y monitorización en caliente) y el controlador de tarjetas, que fija el límite global a `profile.maxFps`. Las demos no importan `raf-loop`; usan su propio `requestAnimationFrame` con limpieza.

### 3.2 `lib/canvas-gate.ts`

**Responsabilidad:** garantizar que solo una demo con `canvas: true` (que implica `heavy: true`) tenga el turno de canvas/WebGL; al conceder el turno a otra, la anterior recibe `onRevoked` y debe pausarse antes de que la nueva empiece.

```ts
export interface CanvasLease {
  readonly owner: string;
  readonly active: boolean;   // false si otro owner arrebató el gate o si se liberó
  release(): void;
}

export function acquireCanvas(owner: string, onRevoked: () => void): CanvasLease;
export function currentCanvasOwner(): string | null;
export function subscribeCanvasOwner(listener: (owner: string | null) => void): () => void;
```

- **Adquisición:** si no hay dueño, se activa el nuevo lease y se devuelve. Si ya hay otro dueño, el nuevo lease se convierte en el actual, se notifica a los suscriptores y se llama a `onRevoked()` del anterior; `acquireCanvas` no retorna hasta que `onRevoked()` termina, de modo que la demo nueva no empieza a pintar antes de que la anterior esté pausada.
- **Reentrancia:** si `onRevoked` llama al gate (por ejemplo, otra demo adquiere el turno), gana la última adquisición: los leases anteriores quedan con `active === false`. Un `release()` de un lease obsoleto no libera al dueño actual (se compara una ficha interna, no solo el nombre).
- **Mismo owner:** si `owner` ya es el dueño actual, se devuelve un lease equivalente al existente sin volver a llamar a `onRevoked` (idempotente).
- **Liberación:** solo el lease activo puede liberar; deja el gate libre, no reanuda automáticamente a nadie (el controlador decide según viewport y pestaña) y notifica `null`.
- **Errores en `onRevoked`:** se propaga la excepción al llamador de `acquireCanvas` tras dejar el estado consistente; el lease nuevo queda activo.
- **Uso (D2, D9):** `demo-card-client.ts` adquiere el gate solo para tarjetas con `canvas: true` (y solo al pulsar "Ejecutar"); las tarjetas `heavy` con `canvas: false` no lo usan. Las demos no llaman ni importan el gate directamente; por eso solo las demos que declaran `canvas: true` pueden usar canvas/WebGL.

### 3.3 `lib/device-tier.ts`

**Responsabilidad:** clasificar el dispositivo en `low | mid | high`, exponer `maxFps`, `dpr` y `reducedMotion`, ejecutar el micro-benchmark de los primeros frames y degradar en caliente sin subir de nivel automáticamente.

```ts
export interface DeviceSignals {
  hardwareConcurrency?: number;
  deviceMemory?: number;     // GB; `navigator.deviceMemory` solo existe en Chromium
  saveData?: boolean;        // `navigator.connection?.saveData`
  reducedMotion: boolean;
}
export interface DeviceProfile {
  tier: DeviceTier;
  maxFps: 30 | 60;
  dpr: number;
  reducedMotion: boolean;
  reasons: readonly string[]; // p. ej. ['save-data'], ['cores<=4'], ['fps-probe']
}

export function classifyDevice(signals: DeviceSignals): DeviceTier; // función pura
export function getDeviceProfile(): DeviceProfile;                  // caché síncrona
export function subscribeDeviceProfile(listener: (profile: DeviceProfile) => void): () => void;
export function startDeviceTierMonitor(): void;                    // idempotente
export function reportFrameSample(deltaMs: number): void;          // lo llama raf-loop
```

Clasificación inicial (heurística síncrona, sin rAF):

1. `saveData === true` → `low`.
2. `hardwareConcurrency <= 2` o (`deviceMemory` definido y `<= 2`) → `low`.
3. `hardwareConcurrency <= 4` o (`deviceMemory` definido y `<= 4`) → `mid`.
4. Resto → `high`; si faltan señales se usa `mid` como base conservadora (nunca se sube por encima de la heurística).

Derivados (D6): `low → maxFps 30, dpr cap 1`; `mid → maxFps 60, dpr cap 1.5`; `high → maxFps 60, dpr cap 2`. `dpr = min(window.devicePixelRatio || 1, cap)` (nunca se reescala hacia arriba).

Micro-benchmark y degradación en caliente:

- `startDeviceTierMonitor()` registra `matchMedia('(prefers-reduced-motion: reduce)')`, se suscribe a `raf-loop` como un suscriptor temporal durante 30 frames visibles y calcula los FPS efectivos con las marcas de `raf-frame` (ignorando el primer delta y cualquier frame con la pestaña oculta).
- Si `reducedMotion` es `true` no se ejecuta el probe (no habrá animaciones continuas); el perfil queda con la heurística.
- Regla de degradación (D6): con FPS sostenidos `< 45` se baja un nivel; `< 28` se baja a `low`. El probe inicial solo puede bajar el tier; nunca lo sube. Si el resultado es igual o mejor que la heurística, no hay cambio.
- Monitorización continua: el controlador registra `reportFrameSample` en `raf-loop` mediante `setRafFrameListener`. `device-tier` mantiene una ventana móvil de 60 frames; si la media de FPS cae por debajo de los mismos umbrales durante dos ventanas consecutivas, degrada un nivel (con histéresis para no oscilar). Sin frames (sin suscriptores) no hay trabajo de monitorización.
- Cada cambio actualiza el objeto `DeviceProfile` cacheado, notifica a los suscriptores y estos actualizan `ctx` en las tarjetas y el límite de `raf-loop`. `reasons` explica la causa para depuración.
- Cambios de `prefers-reduced-motion`: se actualiza `profile.reducedMotion` y se notifica; no cambian el tier. La variable CSS global ya reacciona por media query sin JavaScript.
- Bordes: `navigator.deviceMemory` y `navigator.connection` se leen con tipos opcionales (`Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }`); un `hardwareConcurrency` ausente o 0 se trata como señal desconocida; el probe se cancela si la pestaña se oculta y se reinicia al volver; los frames con `deltaMs > 250` se descartan para no degradar por una pausa larga; `startDeviceTierMonitor()` es idempotente; si no hay `window`, `getDeviceProfile()` devuelve un perfil `mid` neutro.

## 4. Docker Compose

### 4.1 Servicios

| Servicio | Imagen / target | Comando | Perfil | Puertos | Volúmenes |
|---|---|---|---|---|---|
| `install` | `node:22.23.4-alpine` | `npm install --package-lock-only` | `tools` | — | `.:/app` |
| `dev` | build target `app` (Alpine) | `npm run dev -- --host 0.0.0.0 --port 4321` | — | `4321:4321` | `.:/app`, volumen `node_modules` en `/app/node_modules` |
| `build` | build target `app` (Alpine) | `npm run build` | — | — | `.:/app`, volumen `node_modules` en `/app/node_modules` |
| `lighthouse` | build target `lighthouse` (Debian slim + Chromium) | `npm run lighthouse` (`lhci autorun`) | `lighthouse` | — (sirve `dist` en localhost dentro del contenedor) | `./dist:/app/dist:ro`, `./lighthouserc.cjs:/app/lighthouserc.cjs:ro`, `./.lighthouseci:/app/.lighthouseci` |

`docker-compose.yml` (esquema):

```yaml
name: web-components-showcase

services:
  install:
    image: node:22.23.4-alpine
    working_dir: /app
    profiles: ["tools"]
    volumes: [".:/app"]
    command: ["npm", "install", "--package-lock-only"]

  dev:
    build: { context: ., target: app }
    working_dir: /app
    command: ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "4321"]
    ports: ["4321:4321"]
    volumes:
      - .:/app
      - node_modules:/app/node_modules

  build:
    build: { context: ., target: app }
    working_dir: /app
    command: ["npm", "run", "build"]
    volumes:
      - .:/app
      - node_modules:/app/node_modules

  lighthouse:
    build: { context: ., target: lighthouse }
    profiles: ["lighthouse"]
    working_dir: /app
    volumes:
      - ./dist:/app/dist:ro
      - ./lighthouserc.cjs:/app/lighthouserc.cjs:ro
      - ./.lighthouseci:/app/.lighthouseci
    command: ["npm", "run", "lighthouse"]

volumes:
  node_modules:
```

Comandos oficiales:

```bash
docker compose up dev                                      # RF-1 / CA-6
docker compose run --rm build                              # RF-2: genera ./dist
docker compose --profile lighthouse run --rm lighthouse    # auditoría local (perfil)
```

El README y la documentación usan la forma explícita con `--profile` (D12). El perfil es obligatorio para `docker compose up` y `docker compose --profile lighthouse build lighthouse`.

### 4.2 Dockerfile y `node_modules`

- **`app` (Alpine):** `FROM node:22.23.4-alpine AS deps`, `WORKDIR /app`, copia `package.json` y `package-lock.json`, `RUN npm ci` y guarda el hash del lockfile en `node_modules/.lock.sha256`. Después `COPY docker/entrypoint.sh` + `chmod +x`, `COPY . .` (con `.dockerignore` excluyendo `node_modules`, `dist`, `.astro`, `.lighthouseci`, `.git`) y `ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]`. `dev` y `build` usan este target y sobrescriben el comando.
- **`lighthouse` (Debian slim):** `FROM node:22.23.4-bookworm-slim AS lighthouse`, instala `chromium`, `ca-certificates` y `fonts-liberation` con `apt-get --no-install-recommends`, fija `CHROME_PATH=/usr/bin/chromium`, copia `package*.json`, ejecuta `npm ci` con el mismo sello, copia el entrypoint y `lighthouserc.cjs`. No monta `node_modules` (usa el de la imagen). Se elige Debian para el navegador porque Chromium en Alpine/musl es más frágil; las imágenes de la aplicación siguen en `node:22.23.4-alpine` (D8).
- **Entrypoint:** compara el SHA-256 de `package-lock.json` con `node_modules/.lock.sha256`; si no coincide (o no existe), ejecuta `npm ci` y actualiza el sello; después `exec "$@"`. Así el volumen con nombre no se queda obsoleto tras cambiar dependencias, y la primera ejecución no reinstala porque la imagen ya trae el sello. `.gitattributes` fuerza `eol=lf` en `*.sh` para evitar el fallo de shebang con CRLF en Windows.
- **Volumen con nombre:** `node_modules` evita mezclar binarios nativos de Windows con los de Linux. Al montarse por primera vez sobre `/app/node_modules`, Docker copia el contenido de la imagen (incluido el sello).
- **`.nvmrc`:** contiene `22.23.4`; se usa en Cloudflare Pages y documenta la versión. En Docker la versión está fijada por la etiqueta de la imagen.

### 4.3 Polling en Windows

`astro.config.ts` fija `server.host: true`, `server.port: 4321` y:

```ts
vite: {
  server: {
    watch: {
      usePolling: true,   // Docker Desktop sobre Windows/WSL2 no propaga inotify del bind mount
      interval: 300,      // ms; reduce el consumo de CPU frente al valor por defecto
    },
  },
},
```

Context7 `/vitejs/vite` advierte que `usePolling` aumenta el uso de CPU; el intervalo de 300 ms es el compromiso elegido. El bind mount `.:/app` permite editar en Windows y ver el cambio en el navegador sin reiniciar el contenedor. No se usa `CHOKIDAR_USEPOLLING` como mecanismo principal para no depender de variables implícitas.

## 5. CI y Lighthouse CI

### 5.1 Workflow de GitHub Actions

`.github/workflows/ci.yml`:

- Disparadores: `push` a `main` y `pull_request` (todas las ramas contra `main`).
- `permissions: contents: read`, `concurrency` por ref con cancelación de ejecuciones anteriores.
- Runner `ubuntu-latest`; pasos:
  1. `actions/checkout@7.0.1`.
  2. `docker compose build dev build lighthouse`.
  3. `docker compose run --rm dev npm run check` (TypeScript + `.astro`).
  4. `docker compose run --rm build` (genera `dist/`, valida el registro).
  5. `docker compose --profile lighthouse run --rm lighthouse` (falla con código distinto de 0 si alguna aserción `error` se incumple).
  6. `actions/upload-artifact@7.0.2` con `.lighthouseci/reports/` (`if: always()`), para conservar los informes HTML/JSON.
- Todo se ejecuta con Docker Compose, igual que en local; CI no instala Node en el runner.
- Cloudflare Pages construye por su cuenta (sección 6); para que un fallo de CI no llegue a producción se recomienda proteger `main` con el check de CI como requerido.

### 5.2 Configuración de Lighthouse CI (`lighthouserc.cjs`)

Se usa `staticDistDir: './dist'`, que levanta un servidor estático interno y reemplaza el puerto de las URLs `http://localhost/...` (Context7 LHCI v0.18.0). Se fijan URLs explícitas con `index.html` para que la matriz de aserciones sea determinista:

- `http://localhost/index.html`
- `http://localhost/{botones,cards,formularios,fondos,mouse,transiciones}/index.html`
- `http://localhost/rendimiento/index.html`
- `http://localhost/demo/<id>/index.html` para cada demo construida; la lista se descubre leyendo `dist/demo/*/index.html` al cargar la configuración (las demos de ejemplo cambian de id sin romper la CI).

Configuración (esquema):

```js
const fs = require('node:fs');
const path = require('node:path');

const categories = ['botones', 'cards', 'formularios', 'fondos', 'mouse', 'transiciones'];
const demoDir = path.join(__dirname, 'dist', 'demo');
const demoIds = fs.existsSync(demoDir)
  ? fs.readdirSync(demoDir).filter((id) => fs.existsSync(path.join(demoDir, id, 'index.html')))
  : [];

const urls = [
  'http://localhost/index.html',
  ...categories.map((c) => `http://localhost/${c}/index.html`),
  'http://localhost/rendimiento/index.html',
  ...demoIds.map((id) => `http://localhost/demo/${id}/index.html`),
];

const common = {
  'largest-contentful-paint': ['error', { maxNumericValue: 1800, aggregationMethod: 'median' }],
  'cumulative-layout-shift': ['error', { maxNumericValue: 0.02, aggregationMethod: 'median' }],
  'total-blocking-time': ['error', { maxNumericValue: 150, aggregationMethod: 'median' }],
  'categories:accessibility': ['error', { minScore: 1, aggregationMethod: 'median' }],
};

module.exports = {
  ci: {
    collect: {
      staticDistDir: './dist',
      url: urls,
      numberOfRuns: 3,
      settings: {
        // Lighthouse usa su configuración móvil por defecto (throttling simulado, 4G móvil)
        chromeFlags: '--no-sandbox --disable-dev-shm-usage --disable-gpu',
      },
    },
    assert: {
      assertMatrix: [
        {
          matchingUrlPattern: '^http://localhost:\\d+/index\\.html$',
          assertions: {
            ...common,
            'resource-summary:script:size': ['error', { maxNumericValue: 30720, aggregationMethod: 'median' }],
          },
        },
        {
          matchingUrlPattern: '.*',
          assertions: {
            ...common,
            'resource-summary:script:size': ['error', { maxNumericValue: 122880, aggregationMethod: 'median' }],
          },
        },
      ],
    },
    upload: { target: 'filesystem', outputDir: './.lighthouseci/reports' },
  },
};
```

### 5.3 Aserciones y presupuesto de la constitución

| Presupuesto | Aserción LHCI | Umbral | Agregación | Cobertura |
|---|---|---|---|---|
| LCP móvil 4G simulada ≤ 1.8 s | `largest-contentful-paint` | `maxNumericValue: 1800` ms | mediana de 3 ejecuciones | Todas las URLs auditadas |
| CLS ≤ 0.02 | `cumulative-layout-shift` | `maxNumericValue: 0.02` | mediana | Todas |
| TBT ≤ 150 ms | `total-blocking-time` | `maxNumericValue: 150` ms | mediana | Todas |
| JS inicial home ≤ 30 KB gzip (CA-2; la constitución permite 80 KB, se aplica el límite más estricto de Fase 1) | `resource-summary:script:size` | `maxNumericValue: 30720` bytes | mediana | Solo `/index.html` |
| JS inicial por página de categoría ≤ 120 KB gzip | `resource-summary:script:size` | `maxNumericValue: 122880` bytes | mediana | Resto de URLs (incluye home y detalles, que quedan por debajo del límite de categoría) |
| Accesibilidad = 100 (CA-3) | `categories:accessibility` | `minScore: 1` | mediana | Todas |

Notas:

- LHCI expresa `maxNumericValue` de recursos en bytes; se usa 1 KB = 1024 bytes. `resource-summary:script:size` mide el tamaño de transferencia comprimido que observa Lighthouse, que se acepta como comprobación práctica del presupuesto «gzip» (D7, D13).
- Se ejecutan 10 URLs en Fase 1 (home, 6 categorías, `/rendimiento` y 2 detalles de demo) × 3 ejecuciones = 30 auditorías. El valor por defecto de LHCI ya es móvil; no se fija `preset: 'desktop'`.
- **No se asertan en LHCI:** INP, long tasks durante la interacción y FPS. El audit `interaction-to-next-paint` de Lighthouse 13.9.0 declara `supportedModes: ['timespan']` y devuelve `notApplicable` en navegación con throttling simulado; LHCI `autorun` no ejecuta user flows. La aserción de `long-tasks` de LHCI mide la carga, no la interacción. Los FPS dependen de hardware físico. Se verifican con la checklist manual de §5.4 (Chrome DevTools MCP) y se evaluará un job de Lighthouse user-flow en una fase posterior (D7, D13).

### 5.4 Checklist manual de rendimiento (INP, long tasks de interacción y FPS)

No forma parte de la puerta de CI en Fase 1; se ejecuta con **Chrome DevTools MCP** sobre el sitio servido con `docker compose up dev` y se documenta en la PR de cierre (T-25, CA-8). Objetivos de la constitución §2 sin cambios: INP <= 100 ms, long tasks durante la interacción < 50 ms, FPS >= 55 en equipo medio y >= 30 con degradación en gama baja.

1. Preparar el entorno: `docker compose up dev`, abrir Chrome DevTools MCP en `http://localhost:4321` y anotar fecha, commit, equipo y condiciones de red.
2. **Trazas de rendimiento con CPU throttling 4x:** abrir una página de categoría con demos JS, iniciar una traza de Performance, hacer scroll hasta la demo, interactuar (hover, clic en la demo, cambio de pestaña de código y copiar) y detener la traza. Comprobar INP <= 100 ms y que no hay long tasks >= 50 ms atribuibles a la interacción.
3. **Repetir con CPU throttling 6x** y con una segunda página de categoría (o la demo con más trabajo JS disponible). Anotar peor INP y long task máxima observados.
4. **FPS:** con la demo JS continua visible durante al menos 5 s, medir FPS en la traza/DevTools: >= 55 en equipo medio; con el perfil `device-tier` degradado a `low` (o CPU throttling 6x) >= 30 sin caídas sostenidas. Comprobar que al salir del viewport o al ocultar la pestaña no se siguen programando frames.
5. **Reduced motion:** emular `prefers-reduced-motion: reduce` y confirmar que no hay animación continua y se muestra el estado estático equivalente.
6. **Registro y corrección:** adjuntar capturas/trazas y valores en la PR; cualquier incumplimiento se corrige antes de cerrar la puerta de fase (T-24). Posible job de Lighthouse user-flow (INP/long tasks) en una fase posterior cuando haya más demos interactivas reales (D7, D13).

## 6. Cloudflare Pages

**Método recomendado: Git integration** (conectar el repositorio de GitHub directamente en el dashboard de Cloudflare Pages). Es gratuito y aporta despliegue automático de `main`, previews por rama/PR y checks de estado, sin guardar tokens de Cloudflare en GitHub. La alternativa (GitHub Actions + `wrangler pages deploy`) exigiría `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` como secretos y un paso adicional de despliegue; se descarta para Fase 1.

Configuración del proyecto en Cloudflare:

| Ajuste | Valor |
|---|---|
| Repositorio | el de GitHub del proyecto |
| Nombre del proyecto | `web-components-showcase` (D10) |
| Rama de producción | `main` |
| Directorio raíz | `/` (raíz del repo) |
| Comando de build | `npm run build` |
| Directorio de salida | `dist` |
| Variable de entorno | `NODE_VERSION=22.23.4` (además del `.nvmrc` versionado; el valor por defecto documentado de Pages es Node 18.17.1) |
| Plan | Free |

- El build de Pages instala con el lockfile y ejecuta `astro build`; la validación del registro corre dentro de `astro build`, así que un `meta.json` inválido también rompe el despliegue.
- `main` se despliega en la URL pública `https://web-components-showcase.pages.dev` (D10); las demás ramas generan previews. Un dominio propio, si se configura, queda como decisión opcional del propietario y no bloquea la fase. Cuando exista URL final se puede fijar `site` en `astro.config.ts` (opcional en Fase 1).
- Límites gratuitos consultados: 500 builds/mes, 1 build concurrente, timeout de 20 minutos por build, hasta 20 000 archivos por sitio (suficiente para el proyecto).
- Pasos manuales: crear el repositorio remoto en GitHub y subir `main`; en Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git; seleccionar el repo, nombre del proyecto `web-components-showcase`, rama `main`, build `npm run build`, salida `dist` y variable `NODE_VERSION=22.23.4`; guardar; esperar el primer deploy y comprobar la URL. No requiere tarjeta ni plan de pago.

## 7. Riesgos, mitigaciones y supuestos

### 7.1 Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Astro 7 exige Node ≥ 22.23.4 y Cloudflare usa Node 18.17.1 por defecto | Build de Pages falla | Imagen `node:22.23.4-alpine`, `.nvmrc` con `22.23.4` y variable `NODE_VERSION=22.23.4` en Pages; CI con la misma imagen |
| TypeScript 7 rompe `@astrojs/check` | `npm run check` falla | Fijar `typescript@6.0.3` (peer de `@astrojs/check@0.9.12`) |
| Versiones futuras de Astro/Vite/LHCI cambian APIs | Roturas silenciosas | Versiones directas exactas, `package-lock.json` versionado y `npm ci`; actualizaciones en tareas propias con nueva verificación |
| Chromium en Alpine/musl falla en CI | Lighthouse no arranca | Target `lighthouse` sobre `node:22.23.4-bookworm-slim`, `CHROME_PATH`, `--no-sandbox --disable-dev-shm-usage`; mismo target en local y CI |
| LHCI mide TBT/LCP con variabilidad entre ejecuciones | Falsos rojos en CI | 3 ejecuciones con mediana; home sin JS; fuentes del sistema; si es inestable, subir a 5 ejecuciones (coste ~1–2 min más) |
| El volumen `node_modules` queda obsoleto al cambiar el lockfile | Módulos desactualizados | Entrypoint con hash SHA-256 y `npm ci` automático; `docker compose build` tras cambiar dependencias |
| CRLF en `docker/entrypoint.sh` desde Windows | Contenedor no arranca | `.gitattributes` con `*.sh text eol=lf` |
| Polling de Vite alto en CPU o recargas lentas | Mala experiencia en Windows | Intervalo de 300 ms; backend WSL2 de Docker Desktop; si es insuficiente, documentar montaje dentro de WSL2 |
| La rama `heavy`/`canvas-gate` no tiene demo permanente en Fase 1 | Regresión no detectada | Verificación con fixture temporal `heavy: true, canvas: true` en T-18 y pruebas de consola de `canvas-gate` en T-08; `heavy` sin canvas (`canvas: false`) se cubre con la misma fixture; las demos reales de canvas llegan en fases posteriores |
| INP, long tasks de interacción y FPS no están cubiertos por LHCI | El presupuesto de la constitución puede incumplirse sin fallo de CI | Checklist manual §5.4 y T-25; posible job de Lighthouse user-flow en fase posterior (D7, D13) |
| Las demos no comparten `raf-loop` | Varios rAF si las demos gestionan su propio bucle | Aceptado por D9: las demos son autocontenidas y usan su propio rAF con limpieza; `raf-loop` es solo de plataforma (device-tier y controlador); el presupuesto de FPS se revisa por demo con la checklist manual (T-25) |
| Builds de Pages no ejecutan Lighthouse | Un cambio que rompe el presupuesto puede desplegarse | Proteger `main` con el check de CI como requerido; previews de Pages no son producción |
| Shadow DOM declarativo en navegadores muy antiguos | Preview no renderiza sin JS | Navegadores modernos soportan `shadowrootmode`; el proyecto no fija soporte a navegadores antiguos. Las demos `heavy` no dependen de DSD |

### 7.2 Supuestos

- **S-01:** Node 22.23.4, npm y Docker Desktop con Compose v2 son el entorno; no se usa pnpm/yarn ni Node del host.
- **S-02:** Las versiones directas se fijan exactas (Astro 7.5.2, TypeScript 6.0.3, `@astrojs/check` 0.9.12, `@lhci/cli` 0.18.0); Vite 8.4.4, Shiki 4.6.1 y Zod 4.6.7 quedan fijadas por lockfile.
- **S-03 (D3):** Convención de archivos por demo: `meta.json`, `demo.html`, `demo.css`, `demo.js` (solo si `requiresJs` es `true`), `prompt.txt`, poster obligatorio (`preview.poster`) y vídeo opcional (`preview.video`). `demo.js` se escribe en JavaScript plano sin imports (D9) para que el código copiado funcione tal cual.
- **S-04 (D2, D3):** `requiresJs` es `true` si y solo si existe `demo.js`; `heavy: true` implica `requiresJs: true`; `canvas: true` implica `heavy: true`. Sin `canvas`, `heavy: true` solo significa carga diferida.
- **S-05 (D1):** `lightAlternative` es opcional o `null`; si tiene valor debe existir, ser otro id y puede estar en otra categoría; el build falla en caso contrario.
- **S-06 (D2):** Solo las demos con `canvas: true` (que implican `heavy: true`) usan canvas/WebGL y pasan por `canvas-gate`; `heavy: true` con `canvas: false` es carga diferida sin canvas ni gate.
- **S-07 (D4):** «cargar su código bajo demanda» en `heavy` significa cargar el módulo ejecutable (`demo.js`) con `import()`; las pestañas de código fuente son HTML estático resaltado en build con Shiki.
- **S-08 (D5):** `ctx` es mutable/vivo; la degradación en caliente se refleja actualizando en sitio `tier`, `maxFps`, `dpr` y `reducedMotion`, y el límite global de `raf-loop`. Las demos leen esos campos en cada frame; sin callbacks ni miembros nuevos en el contrato.
- **S-09 (D6):** Topes de `dpr`: `low` 1, `mid` 1.5, `high` 2; `maxFps`: 30 para `low`, 60 para `mid`/`high`. Degradación: < 45 FPS sostenidos baja un nivel, < 28 FPS a `low`, sin subidas automáticas.
- **S-10 (D3):** En Fase 1 el poster puede ser un SVG/WebP/AVIF/PNG/JPG propio; el vídeo es opcional (las capturas finales son Fase 6). `prompt.txt` es obligatorio.
- **S-11 (D3):** `tech` es un array no vacío de strings; `tags` es un array de strings (puede estar vacío).
- **S-12:** La home no muestra `DemoCard`; las categorías listan tarjetas y `/demo/[id]` muestra la tarjeta completa.
- **S-13 (D7, D13):** Presupuesto de tamaño: 1 KB = 1024 bytes; `resource-summary:script:size` (transferencia comprimida) se acepta como verificación de «gzip».
- **S-14 (D7, D13):** LHCI cubre LCP, CLS, TBT, JS y accesibilidad en modo navegación; INP, long tasks de interacción y FPS quedan fuera de la puerta automatizada en Fase 1 y se verifican con la checklist manual de §5.4 (T-25), con posible Lighthouse user-flow en fase posterior.
- **S-15 (D9):** Las demos son autocontenidas y no importan helpers de plataforma (`raf-loop`, `device-tier`, `canvas-gate`); usan su propio `requestAnimationFrame` con limpieza y cumplen `pause()`/`resume()`/`destroy()` y el `ctx` vivo. `raf-loop` solo lo usan `device-tier` y el controlador de tarjetas; `canvas-gate` solo el controlador.
- **S-16 (D10):** El proyecto de Cloudflare Pages se conecta por Git integration con nombre `web-components-showcase` y rama `main`; el repositorio remoto de GitHub se crea antes de T-21. Un dominio propio es opcional y no bloquea la fase.
- **S-17:** Los umbrales automatizados se evalúan con la mediana de 3 ejecuciones y la configuración móvil por defecto de Lighthouse (throttling simulado).
- **S-18 (D7, D13):** INP, long tasks de interacción y FPS se verifican con la checklist manual de §5.4 usando Chrome DevTools MCP; no bloquean CI en Fase 1 y se revisan en T-25/T-24. Se evaluará un job de Lighthouse user-flow en una fase posterior.

## 8. Trazabilidad

| Requisito | Tareas que lo satisfacen | Nota |
|---|---|---|
| RF-1 | T-02, T-03, T-24 | `docker compose up dev` en `:4321` con polling |
| RF-2 | T-02, T-03, T-06, T-15, T-16, T-24 | `docker compose run --rm build` genera `dist/` |
| RF-3 | T-05, T-06, T-16 | Registro por categoría + validación de esquema, implicaciones (`canvas ⇒ heavy`, `heavy ⇒ requiresJs`) y referencias |
| RF-4 | T-04, T-10, T-11, T-13, T-14, T-15, T-16, T-17, T-18, T-19 | Incluye preview, pestañas Shiki (JS solo si `demo.js`), prompt, CostBadge, `lightAlternative` opcional, heavy con poster/Ejecutar y `import()` de `demo.js` |
| RF-5 | T-09, T-17, T-19 | `device-tier`: señales + probe + degradación en caliente (D6) |
| RF-6 | T-07, T-09, T-17 | `raf-loop` único de plataforma, límite de FPS; las demos no lo importan (D9) |
| RF-7 | T-08, T-18 | Gate solo para `canvas: true` y su integración en tarjetas heavy; verificado con fixture temporal |
| RF-8 | T-11, T-17, T-18, T-19 | Pausa por IntersectionObserver, `visibilitychange` y gate |
| RF-9 | T-09, T-10, T-11, T-12, T-17, T-19 | `ctx.reducedMotion` + `--reduced-motion` global + estados estáticos |
| RF-10 | T-20, T-21, T-24, T-25 | Build, check y LHCI en push/PR (presupuestos automatizados); checklist manual INP/long tasks/FPS en T-25 |
| RF-11 | T-22, T-23, T-24 | Cloudflare Pages desde `main` por Git integration (proyecto `web-components-showcase`, D10) |
| CA-1 | T-12, T-16, T-20, T-24 | Home sin JS y sin fuentes externas; aserciones LCP/CLS/TBT |
| CA-2 | T-16, T-20, T-24 | Home sin `<script>`; aserción de 30 720 bytes |
| CA-3 | T-12, T-14, T-15, T-16, T-20, T-24 | Accesibilidad 100 en `/` y categorías (y resto de URLs) |
| CA-4 | T-10, T-11, T-17, T-18, T-19, T-24 | Verificación en DevTools con `window.__wcs`; demos autocontenidas y `ctx` vivo |
| CA-5 | T-05, T-06, T-24 | `meta.json` inválido, `lightAlternative` inexistente/igual al propio id o `canvas` sin `heavy` rompe el build |
| CA-6 | T-02, T-03, T-24 | Windows + Docker Compose sin Node en el host |
| CA-7 | T-21, T-22, T-24 | CI verde en `main` + URL pública de Pages |
| CA-8 | T-25, T-24 | Checklist manual de rendimiento con Chrome DevTools MCP (INP, long tasks de interacción, FPS) |

## 9. Decisiones de revisión y preguntas abiertas

### Resueltas (D1–D14)

- **D1 (Q-1) — `lightAlternative` opcional.** String o `null`; si existe debe referenciar un id existente distinto del propio id; el build falla si no. Afecta a spec §5/§6, constitución §6, esquema, registro, `DemoCard` y `CodeTabs`.
- **D2 (Q-2) — `canvas` explícito.** Campo booleano por defecto `false`; `canvas: true` implica `heavy: true`, reserva turno en `canvas-gate` y es la única forma de usar canvas/WebGL; `heavy: true` sin canvas es carga diferida sin gate.
- **D3 (Q-3) — Convención de archivos.** `demo.html`, `demo.css`, `demo.js` (solo si `requiresJs`), `prompt.txt`, poster obligatorio y vídeo opcional; `tech` no vacío de strings y `tags` array de strings; pestaña JS solo si existe `demo.js`.
- **D4 (Q-4) — Qué se carga bajo demanda.** En `heavy`, `demo.js` se importa con `import()`; las pestañas de código son HTML estático resaltado con Shiki en build.
- **D5 (Q-5) — `DemoContext` vivo.** `tier`, `maxFps`, `dpr` y `reducedMotion` se actualizan en sitio y las demos los leen en cada frame; sin callbacks ni miembros nuevos.
- **D6 (Q-6) — Topes y degradación.** DPR `low 1 / mid 1.5 / high 2`; `maxFps` 30 en `low`, 60 en el resto; menos de 45 FPS sostenidos baja un nivel, menos de 28 pasa a `low`; sin subidas automáticas.
- **D7 (Q-7) — Alcance de LHCI y checklist manual.** LHCI (modo navegación) cubre LCP, CLS, TBT, JS y accesibilidad; INP, long tasks de interacción y FPS se verifican con checklist manual de Chrome DevTools MCP (trazas, CPU throttling 4x/6x, FPS), con posible job de Lighthouse user-flow en fase posterior; `resource-summary:script:size` se acepta para «gzip» y 1 KB = 1024 bytes.
- **D8 (Q-8) — Imágenes Docker.** `node:22.23.4-alpine` para dev/build y `node:22.23.4-bookworm-slim` con Chromium para lighthouse.
- **D9 (Q-9) — Demos autocontenidas.** No importan helpers de plataforma (`raf-loop`, `device-tier`, `canvas-gate`); usan su propio rAF con limpieza y cumplen `pause()`/`resume()`/`destroy()` y el `ctx` vivo; `raf-loop` es solo de plataforma.
- **D10 (Q-10) — Cloudflare Pages.** Git integration, rama `main`, build `npm run build`, salida `dist`, `NODE_VERSION=22.23.4`, proyecto `web-components-showcase`.
- **D11 — Carga diferida sin directivas de isla.** Se sustituyen las directivas de isla de Astro (que solo aplican a componentes de framework) por un controlador propio con `IntersectionObserver` e `import()` dinámico.
- **D12 — Comando de Lighthouse.** `docker compose --profile lighthouse run --rm lighthouse` en README y docs.
- **D13 — Presupuestos separados.** Constitución §2, §4 y §6 y spec RF-10 separan los presupuestos verificables por LHCI (modo navegación) de los verificados manualmente (INP, long tasks de interacción y FPS), sin cambiar los objetivos numéricos.
- **D14 — `heavy` exige `requiresJs`.** `heavy: true` requiere `requiresJs: true` porque una demo pesada siempre tiene ejecución diferida (`demo.js`) que cargar; el build falla si se declara `heavy: true` con `requiresJs: false`.

### Preguntas abiertas

Ninguna bloqueante para Fase 1. Quedan como decisiones no bloqueantes del propietario:

- **Dominio propio de Cloudflare Pages (Q-10 residual):** D10 fija el proyecto `web-components-showcase` y `https://web-components-showcase.pages.dev`; un dominio propio es opcional y no afecta a la puerta de salida.
- **Equipo de referencia para FPS:** la checklist manual de §5.4 se ejecuta en el equipo disponible y se documenta en la PR (fecha, commit, equipo, throttling); no se fija un modelo concreto en Fase 1.
