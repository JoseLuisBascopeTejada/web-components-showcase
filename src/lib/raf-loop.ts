/**
 * Bucle `requestAnimationFrame` compartido de la plataforma (plan Fase 1, §3.1).
 *
 * Un único rAF atiende a todos los suscriptores de la página, con límite de FPS
 * global y por suscripción, y se suspende cuando la pestaña está oculta.
 * Uso interno de la plataforma (D9): `device-tier` y el controlador de tarjetas.
 * Las demos no importan este módulo.
 */

export type RafCallback = (timeMs: number, deltaMs: number) => void;

export interface RafSubscription {
  readonly active: boolean;
  unsubscribe(): void;
}

interface InternalSubscription {
  callback: RafCallback;
  maxFps: 30 | 60;
  active: boolean;
  lastInvoked: number | null;
}

const MAX_DELTA_MS = 100;
const FPS_MARGIN_MS = 1;

const subscriptions = new Set<InternalSubscription>();
let frameListener: ((deltaMs: number) => void) | null = null;
let fpsLimit: 30 | 60 = 60;
let rafId: number | null = null;
let inFrame = false;
let lastFrameTime: number | null = null;
let visibilityListening = false;

function hasDom(): boolean {
  return (
    typeof document !== 'undefined' &&
    typeof requestAnimationFrame === 'function' &&
    typeof cancelAnimationFrame === 'function'
  );
}

function clampDelta(delta: number): number {
  if (!Number.isFinite(delta) || delta <= 0) return 0;
  return Math.min(delta, MAX_DELTA_MS);
}

function resetTimings(): void {
  lastFrameTime = null;
  for (const subscription of subscriptions) {
    subscription.lastInvoked = null;
  }
}

function updateVisibilityListener(): void {
  if (!hasDom()) return;
  const needed = subscriptions.size > 0;
  if (needed && !visibilityListening) {
    document.addEventListener('visibilitychange', handleVisibilityChange);
    visibilityListening = true;
  } else if (!needed && visibilityListening) {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    visibilityListening = false;
  }
}

function handleVisibilityChange(): void {
  if (!hasDom()) return;
  if (document.hidden) {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    resetTimings();
    return;
  }
  if (subscriptions.size > 0) {
    resetTimings();
    scheduleFrame();
  }
}

function scheduleFrame(): void {
  if (!hasDom()) return;
  if (rafId !== null || inFrame) return;
  if (subscriptions.size === 0 || document.hidden) return;
  rafId = requestAnimationFrame(runFrame);
}

function removeSubscription(subscription: InternalSubscription): void {
  if (!subscription.active) return;
  subscription.active = false;
  subscriptions.delete(subscription);
  if (subscriptions.size === 0) {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastFrameTime = null;
    updateVisibilityListener();
  }
}

function runFrame(timeMs: number): void {
  rafId = null;
  if (!hasDom() || document.hidden) return;

  inFrame = true;
  try {
    const frameDelta = lastFrameTime === null ? 0 : clampDelta(timeMs - lastFrameTime);
    lastFrameTime = timeMs;

    if (frameListener !== null) {
      try {
        frameListener(frameDelta);
      } catch (error) {
        console.error('[raf-loop] frame listener error', error);
      }
    }

    // Copia para permitir suscribirse/desuscribirse dentro de los callbacks.
    const snapshot = Array.from(subscriptions);
    for (const subscription of snapshot) {
      if (!subscription.active) continue;

      const effectiveFps = Math.min(fpsLimit, subscription.maxFps);
      const minInterval = 1000 / effectiveFps - FPS_MARGIN_MS;
      if (subscription.lastInvoked !== null && timeMs - subscription.lastInvoked < minInterval) {
        continue;
      }

      const deltaMs =
        subscription.lastInvoked === null ? 0 : clampDelta(timeMs - subscription.lastInvoked);
      subscription.lastInvoked = timeMs;

      try {
        subscription.callback(timeMs, deltaMs);
      } catch (error) {
        removeSubscription(subscription);
        console.error('[raf-loop] subscriber callback failed; subscription removed', error);
      }
    }
  } finally {
    inFrame = false;
  }

  if (subscriptions.size > 0) {
    scheduleFrame();
  }
}

export function subscribeRaf(
  callback: RafCallback,
  options?: { maxFps?: 30 | 60 },
): RafSubscription {
  if (!hasDom()) {
    return {
      active: false,
      unsubscribe(): void {},
    };
  }

  const subscription: InternalSubscription = {
    callback,
    maxFps: options?.maxFps ?? 60,
    active: true,
    lastInvoked: null,
  };
  subscriptions.add(subscription);
  updateVisibilityListener();

  if (!document.hidden && !inFrame) {
    scheduleFrame();
  }

  return {
    get active(): boolean {
      return subscription.active;
    },
    unsubscribe(): void {
      removeSubscription(subscription);
    },
  };
}

/** Límite global; se aplica en el siguiente frame. Por defecto 60. */
export function setRafFpsLimit(limit: 30 | 60): void {
  fpsLimit = limit;
}

/**
 * Observa los frames del bucle sin mantenerlo vivo por sí solo.
 * Uso interno de `device-tier`.
 */
export function setRafFrameListener(listener: ((deltaMs: number) => void) | null): void {
  frameListener = listener;
}

export function getRafSnapshot(): { running: boolean; subscribers: number; fpsLimit: 30 | 60 } {
  if (!hasDom()) {
    return { running: false, subscribers: 0, fpsLimit };
  }
  const running =
    (rafId !== null || inFrame) && !document.hidden && subscriptions.size > 0;
  return { running, subscribers: subscriptions.size, fpsLimit };
}
