/**
 * Detección de nivel de dispositivo y degradación en caliente
 * (plan Fase 1, §3.3; decisiones D5 y D6).
 *
 * Clasifica en `low | mid | high`, expone `maxFps`, `dpr` y `reducedMotion`,
 * ejecuta un micro-benchmark de los primeros frames y degrada de nivel sin
 * subir nunca automáticamente. Es un módulo de plataforma: las demos no lo
 * importan (D9).
 */

import type { DeviceTier } from './demo-contract';
import { setRafFrameListener, subscribeRaf, type RafSubscription } from './raf-loop';

export interface DeviceSignals {
  hardwareConcurrency?: number;
  deviceMemory?: number; // GB; `navigator.deviceMemory` solo existe en Chromium
  saveData?: boolean; // `navigator.connection?.saveData`
  reducedMotion: boolean;
}

export interface DeviceProfile {
  tier: DeviceTier;
  maxFps: 30 | 60;
  dpr: number;
  reducedMotion: boolean;
  reasons: readonly string[];
}

type ExtendedNavigator = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

const PROBE_FRAMES = 30;
const PROBE_DISCARD_MS = 250;
const MONITOR_WINDOW_FRAMES = 60;
const MONITOR_DISCARD_MS = 250;
const DEGRADE_WINDOWS = 2;
const LOW_FPS_THRESHOLD = 28;
const MID_FPS_THRESHOLD = 45;

const DPR_CAPS: Record<DeviceTier, number> = {
  low: 1,
  mid: 1.5,
  high: 2,
};

const TIER_RANK: Record<DeviceTier, number> = {
  low: 0,
  mid: 1,
  high: 2,
};

let profile: DeviceProfile | null = null;
const listeners = new Set<(profile: DeviceProfile) => void>();

let monitorStarted = false;

let probeFinished = false;
let probeSubscription: RafSubscription | null = null;
let probeFrameCount = 0;
let probeLastTime: number | null = null;
let probeElapsedMs = 0;

let monitorSamples: number[] = [];
let lowWindowStreak = 0;
let streakAllBelow28 = true;

function readReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function readSignals(): DeviceSignals {
  const signals: DeviceSignals = { reducedMotion: readReducedMotion() };
  if (typeof navigator === 'undefined') return signals;

  const nav = navigator as ExtendedNavigator;
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0) {
    signals.hardwareConcurrency = nav.hardwareConcurrency;
  }
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0) {
    signals.deviceMemory = nav.deviceMemory;
  }
  if (typeof nav.connection?.saveData === 'boolean') {
    signals.saveData = nav.connection.saveData;
  }
  return signals;
}

function usableCores(signals: DeviceSignals): number | undefined {
  const value = signals.hardwareConcurrency;
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
}

function usableMemory(signals: DeviceSignals): number | undefined {
  const value = signals.deviceMemory;
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
}

/** Función pura de clasificación inicial (sin rAF ni acceso al DOM). */
export function classifyDevice(signals: DeviceSignals): DeviceTier {
  if (signals.saveData === true) return 'low';

  const cores = usableCores(signals);
  const memory = usableMemory(signals);

  if ((cores !== undefined && cores <= 2) || (memory !== undefined && memory <= 2)) {
    return 'low';
  }
  if ((cores !== undefined && cores <= 4) || (memory !== undefined && memory <= 4)) {
    return 'mid';
  }
  if (cores === undefined && memory === undefined) {
    return 'mid';
  }
  return 'high';
}

function initialReasons(signals: DeviceSignals, tier: DeviceTier): string[] {
  const reasons: string[] = [];
  if (signals.saveData === true) {
    reasons.push('save-data');
    return reasons;
  }

  const cores = usableCores(signals);
  const memory = usableMemory(signals);

  if (cores !== undefined && cores <= 2) reasons.push('cores<=2');
  if (memory !== undefined && memory <= 2) reasons.push('memory<=2');
  if (tier === 'low') return reasons;

  if (cores !== undefined && cores <= 4) reasons.push('cores<=4');
  if (memory !== undefined && memory <= 4) reasons.push('memory<=4');
  if (cores === undefined && memory === undefined) {
    reasons.push('missing-signals');
    return reasons;
  }
  if (tier === 'high') {
    if (cores !== undefined && cores > 4) reasons.push('cores>4');
    if (memory !== undefined && memory > 4) reasons.push('memory>4');
  }
  return reasons;
}

function maxFpsFor(tier: DeviceTier): 30 | 60 {
  return tier === 'low' ? 30 : 60;
}

function readDevicePixelRatio(): number {
  if (typeof window === 'undefined') return 1;
  const value = window.devicePixelRatio;
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 1;
}

function dprFor(tier: DeviceTier): number {
  return Math.min(readDevicePixelRatio(), DPR_CAPS[tier]);
}

function createProfile(): DeviceProfile {
  if (typeof window === 'undefined') {
    return {
      tier: 'mid',
      maxFps: 60,
      dpr: 1,
      reducedMotion: false,
      reasons: ['no-window'],
    };
  }
  const signals = readSignals();
  const tier = classifyDevice(signals);
  return {
    tier,
    maxFps: maxFpsFor(tier),
    dpr: dprFor(tier),
    reducedMotion: signals.reducedMotion,
    reasons: initialReasons(signals, tier),
  };
}

/** Caché síncrona; en SSR/build devuelve un perfil `mid` neutro. */
export function getDeviceProfile(): DeviceProfile {
  if (profile === null) {
    profile = createProfile();
  }
  return profile;
}

function notifyProfile(): void {
  const current = getDeviceProfile();
  for (const listener of Array.from(listeners)) {
    try {
      listener(current);
    } catch (error) {
      console.error('[device-tier] profile listener error', error);
    }
  }
}

function degradeOneLevel(tier: DeviceTier): DeviceTier {
  return tier === 'high' ? 'mid' : 'low';
}

/** Aplica una degradación en sitio, actualiza derivados y notifica (D6). */
function applyDegradation(nextTier: DeviceTier, reason: string): void {
  const current = getDeviceProfile();
  if (TIER_RANK[nextTier] >= TIER_RANK[current.tier]) return;

  current.tier = nextTier;
  current.maxFps = maxFpsFor(nextTier);
  current.dpr = dprFor(nextTier);
  if (!current.reasons.includes(reason)) {
    current.reasons = [...current.reasons, reason];
  }
  notifyProfile();
}

export function subscribeDeviceProfile(
  listener: (profile: DeviceProfile) => void,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// --- Probe inicial de ~30 frames visibles -----------------------------------

function resetProbeProgress(): void {
  probeFrameCount = 0;
  probeLastTime = null;
  probeElapsedMs = 0;
}

function cancelProbe(): void {
  if (probeSubscription !== null) {
    probeSubscription.unsubscribe();
    probeSubscription = null;
  }
  resetProbeProgress();
}

function finishProbe(): void {
  probeFinished = true;
  cancelProbe();
  resetMonitorWindow();
}

function onProbeFrame(timeMs: number, deltaMs: number): void {
  if (probeFinished) return;
  if (typeof document !== 'undefined' && document.hidden) return;

  if (probeLastTime === null) {
    probeLastTime = timeMs;
    probeFrameCount = 1;
    probeElapsedMs = 0;
    return;
  }

  const gap = timeMs - probeLastTime;
  probeLastTime = timeMs;

  // Descarta pausas largas o marcas reiniciadas por visibilidad y reinicia la
  // ventana para no degradar por un hueco anómalo.
  if (!Number.isFinite(gap) || gap <= 0 || gap > PROBE_DISCARD_MS || deltaMs === 0) {
    probeFrameCount = 1;
    probeElapsedMs = 0;
    return;
  }

  probeFrameCount += 1;
  probeElapsedMs += gap;

  if (probeFrameCount >= PROBE_FRAMES) {
    const intervals = probeFrameCount - 1;
    const fps = probeElapsedMs > 0 ? (intervals * 1000) / probeElapsedMs : 0;
    finishProbe();

    if (!Number.isFinite(fps) || fps <= 0) return;
    const current = getDeviceProfile();
    if (fps < LOW_FPS_THRESHOLD) {
      applyDegradation('low', 'fps-probe');
    } else if (fps < MID_FPS_THRESHOLD) {
      applyDegradation(degradeOneLevel(current.tier), 'fps-probe');
    }
  }
}

function startProbeIfNeeded(): void {
  if (probeFinished || probeSubscription !== null) return;

  if (getDeviceProfile().reducedMotion) {
    probeFinished = true;
    return;
  }
  if (typeof document !== 'undefined' && document.hidden) return;

  resetProbeProgress();
  probeSubscription = subscribeRaf(onProbeFrame);
}

// --- Monitorización continua por ventana de 60 frames -----------------------

function resetMonitorWindow(): void {
  monitorSamples = [];
  lowWindowStreak = 0;
  streakAllBelow28 = true;
}

/**
 * Muestra de frame para la monitorización en caliente.
 * La llama `raf-loop` a través del frame listener (directa o vía controlador).
 */
export function reportFrameSample(deltaMs: number): void {
  if (!Number.isFinite(deltaMs) || deltaMs <= 0) return;

  if (typeof document !== 'undefined' && document.hidden) {
    resetMonitorWindow();
    return;
  }
  if (deltaMs > MONITOR_DISCARD_MS) {
    resetMonitorWindow();
    return;
  }

  monitorSamples.push(deltaMs);
  if (monitorSamples.length < MONITOR_WINDOW_FRAMES) return;

  const totalMs = monitorSamples.reduce((sum, sample) => sum + sample, 0);
  monitorSamples = [];
  const fps = (MONITOR_WINDOW_FRAMES * 1000) / totalMs;
  if (!Number.isFinite(fps)) return;

  const current = getDeviceProfile();
  if (current.tier === 'low') {
    lowWindowStreak = 0;
    streakAllBelow28 = true;
    return;
  }

  if (fps < MID_FPS_THRESHOLD) {
    if (lowWindowStreak === 0) {
      streakAllBelow28 = fps < LOW_FPS_THRESHOLD;
    } else {
      streakAllBelow28 = streakAllBelow28 && fps < LOW_FPS_THRESHOLD;
    }
    lowWindowStreak += 1;

    if (lowWindowStreak >= DEGRADE_WINDOWS) {
      const nextTier = streakAllBelow28 ? 'low' : degradeOneLevel(current.tier);
      lowWindowStreak = 0;
      streakAllBelow28 = true;
      applyDegradation(nextTier, 'fps-monitor');
    }
    return;
  }

  lowWindowStreak = 0;
  streakAllBelow28 = true;
}

// --- Ciclo de vida del monitor ----------------------------------------------

function handleMonitorVisibilityChange(): void {
  if (typeof document === 'undefined') return;
  if (document.hidden) {
    cancelProbe();
    resetMonitorWindow();
  } else {
    startProbeIfNeeded();
  }
}

function handleReducedMotion(matches: boolean): void {
  const current = getDeviceProfile();
  if (current.reducedMotion === matches) return;

  current.reducedMotion = matches;
  if (matches) {
    cancelProbe();
    probeFinished = true;
    resetMonitorWindow();
  }
  notifyProfile();
}

/** Idempotente. Registra matchMedia, el probe inicial y la monitorización. */
export function startDeviceTierMonitor(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (monitorStarted) return;
  monitorStarted = true;

  getDeviceProfile();
  setRafFrameListener(reportFrameSample);

  if (typeof window.matchMedia === 'function') {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    query.addEventListener('change', (event) => {
      handleReducedMotion(event.matches);
    });
  }

  document.addEventListener('visibilitychange', handleMonitorVisibilityChange);
  startProbeIfNeeded();
}
