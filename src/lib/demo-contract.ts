/**
 * Contrato de demos (spec Fase 1, §4).
 *
 * Solo tipos e interfaces, salvo la lista de categorías válidas que comparten
 * el esquema y el registro. No añadir callbacks ni propiedades al contrato:
 * `DemoContext` es un objeto vivo que la plataforma actualiza en sitio (D5).
 */

export const DEMO_CATEGORIES = [
  'botones',
  'cards',
  'formularios',
  'fondos',
  'mouse',
  'transiciones',
] as const;

export type DemoCategory = (typeof DEMO_CATEGORIES)[number];

export type DeviceTier = 'low' | 'mid' | 'high';

export interface DemoContext {
  tier: DeviceTier;
  reducedMotion: boolean;
  maxFps: number; // 30 en low; 60 en mid/high
  dpr: number; // tope: low 1, mid 1.5, high 2
  signal: AbortSignal; // se aborta en destroy
}

export interface DemoInstance {
  pause(): void;
  resume(): void;
  destroy(): void; // limpia listeners, rAF, canvas, observers
}

export type MountDemo = (
  el: HTMLElement,
  ctx: DemoContext,
) => DemoInstance | Promise<DemoInstance>;
