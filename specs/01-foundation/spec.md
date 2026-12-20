# Spec Fase 1: Fundación

Estado: borrador para aprobación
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
- Utilidades: `device-tier`, `raf-loop` compartido, `canvas-gate` (un solo canvas activo).
- 2 demos de ejemplo que validan el contrato: una CSS pura y una con JS e `IntersectionObserver`.
- GitHub Actions con Lighthouse CI y presupuesto.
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
  maxFps: number;          // 30 | 60
  dpr: number;             // limitado a 1.5 o 2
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
  "preview": { "poster": "poster.webp", "video": "preview.webm" },
  "prompt": "prompt.txt",
  "tags": ["click", "feedback"]
}
```

Valores válidos: `category` in `botones | cards | formularios | fondos | mouse | transiciones`; `cost` in `bajo | medio | alto`. El build falla si un `meta.json` es inválido o si `lightAlternative` apunta a un id inexistente.

## 6. Requisitos funcionales
- **RF-1:** `docker compose up dev` levanta el sitio en `http://localhost:4321` con recarga en caliente en Windows (polling activado).
- **RF-2:** `docker compose run --rm build` genera `dist/` estático sin errores.
- **RF-3:** el registro lista demos por categoría a partir de los `meta.json` y valida su esquema.
- **RF-4:** `DemoCard` muestra vista previa, pestañas HTML/CSS/JS y Prompt, badge de costo y alternativa ligera. Las demos con `heavy: true` muestran poster y botón "Ejecutar" y cargan su código bajo demanda.
- **RF-5:** `device-tier` clasifica el dispositivo con `hardwareConcurrency`, `deviceMemory`, `Save-Data` y un micro-benchmark de FPS en los primeros frames, y puede degradar en caliente.
- **RF-6:** `raf-loop` ofrece un único bucle `requestAnimationFrame` compartido con suscripción/desuscripción y límite de FPS.
- **RF-7:** `canvas-gate` garantiza un único canvas/WebGL activo; al activar otro, pausa el anterior.
- **RF-8:** toda demo con JS se pausa fuera del viewport y con la pestaña oculta, vía el wrapper de `DemoCard`.
- **RF-9:** `prefers-reduced-motion: reduce` se expone en `ctx.reducedMotion` y en una variable CSS global.
- **RF-10:** la CI ejecuta build y Lighthouse CI en cada push/PR, y falla si se incumple el presupuesto de la constitución.
- **RF-11:** el sitio se despliega en Cloudflare Pages desde `main`.

## 7. Criterios de aceptación (medibles)
- **CA-1:** home vacía: LCP <= 1.8 s, CLS <= 0.02, TBT <= 150 ms en Lighthouse móvil.
- **CA-2:** JS inicial de la home <= 30 KB gzip en esta fase.
- **CA-3:** Lighthouse accesibilidad = 100 en `/` y en una página de categoría.
- **CA-4:** las 2 demos de ejemplo cumplen: se pausan fuera de viewport, `destroy()` no deja listeners ni rAF activos (verificado en DevTools), y respetan reduced-motion.
- **CA-5:** un `meta.json` inválido hace fallar el build con mensaje claro.
- **CA-6:** `docker compose up dev` funciona en Windows sin Node instalado en el host.
- **CA-7:** el pipeline de CI pasa en verde en `main` y el despliegue es accesible por URL pública.

## 8. Notas técnicas
- Docker: imagen `node:22-alpine`; volumen con nombre para `node_modules`; `server.host = 0.0.0.0`; `vite.server.watch.usePolling = true` en Windows.
- Servicios previstos: `dev`, `build`, `lighthouse` (bajo `profile`).
- Mantener sin dependencias de cliente salvo las estrictamente necesarias; documentar cada una.

## 9. Reparto
- **Agente A:** todo salvo las 2 demos de ejemplo.
- **Agente B:** las 2 demos de ejemplo y su `meta.json`, tras acordar con A el contrato (sección 4). No modifica el contrato.

## 10. Puerta de salida
CA-1 a CA-7 cumplidos y verificados. Solo entonces se abre `specs/02-css-demos/`.