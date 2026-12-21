/**
 * Button ripple demo (plain JavaScript, self-contained, no imports).
 *
 * Contract: mount(el, ctx) -> { pause(), resume(), destroy() }.
 * - Uses its own requestAnimationFrame loop and cancels it on pause/destroy.
 * - Reads ctx.tier, ctx.maxFps, ctx.dpr and ctx.reducedMotion live on every frame.
 * - An internal IntersectionObserver pauses the loop out of the viewport and
 *   resumes it when the demo is visible again.
 * - Only transform and opacity are written to the DOM.
 */

const RING_PERIOD_MS = 2400;
const RIPPLE_DURATION_MS = 520;
const RIPPLE_BASE_PX = 10;

const MAX_RINGS_BY_TIER = { low: 1, mid: 2, high: 3 };
const MAX_RIPPLES_BY_TIER = { low: 2, mid: 4, high: 6 };
const RING_OFFSETS = [0, 0.34, 0.67];

export function mount(el, ctx) {
  const root = el.querySelector('[data-br-root]') || el;
  const btn = root.querySelector('.br-btn');
  const rippleLayer = root.querySelector('.br-ripples');
  const rings = Array.from(root.querySelectorAll('.br-ring'));

  // Listeners are bound to an internal controller that mirrors ctx.signal, so
  // both `ctx.signal` abort (platform) and a direct destroy() remove them all.
  const listeners = new AbortController();
  const bind = (target, type, handler, options) => {
    target.addEventListener(type, handler, { ...options, signal: listeners.signal });
  };

  let destroyed = false;
  let paused = false;
  let inView = true;
  let rafId = 0;
  let running = false;
  let lastFrameTime = 0;
  let lastRenderTime = 0;
  let elapsed = 0;
  let ripples = [];
  let reducedMotionTimer = 0;

  const reducedMotionQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  const ringsForTier = () => MAX_RINGS_BY_TIER[ctx.tier] || MAX_RINGS_BY_TIER.mid;
  const ripplesForTier = () => MAX_RIPPLES_BY_TIER[ctx.tier] || MAX_RIPPLES_BY_TIER.mid;
  const snapToDevicePixels = (value) => {
    const dpr = ctx.dpr > 0 ? ctx.dpr : 1;
    return Math.round(value * dpr) / dpr;
  };

  function renderAmbientRings() {
    const count = ringsForTier();
    for (let i = 0; i < rings.length; i += 1) {
      const ring = rings[i];
      if (i >= count) {
        ring.style.opacity = '0';
        continue;
      }
      const phase = ((elapsed / RING_PERIOD_MS) + RING_OFFSETS[i]) % 1;
      const scale = 1 + phase * 0.3;
      const fadeIn = Math.min(1, phase * 8);
      ring.style.transform = `scale(${scale.toFixed(4)})`;
      ring.style.opacity = ((1 - phase) * 0.55 * fadeIn).toFixed(3);
    }
  }

  function removeRipple(ripple) {
    const index = ripples.indexOf(ripple);
    if (index !== -1) ripples.splice(index, 1);
    ripple.node.remove();
  }

  function clearRipples() {
    for (const ripple of ripples) ripple.node.remove();
    ripples = [];
  }

  function renderRipples() {
    const limit = ripplesForTier();
    while (ripples.length > limit) removeRipple(ripples[0]);

    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      const ripple = ripples[i];
      const progress = Math.min(1, (elapsed - ripple.start) / RIPPLE_DURATION_MS);
      const eased = 1 - (1 - progress) * (1 - progress);
      const scale = 0.1 + eased * (ripple.diameter / RIPPLE_BASE_PX);
      const tx = snapToDevicePixels(ripple.x - RIPPLE_BASE_PX / 2);
      const ty = snapToDevicePixels(ripple.y - RIPPLE_BASE_PX / 2);
      ripple.node.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale.toFixed(4)})`;
      ripple.node.style.opacity = (0.5 * (1 - progress)).toFixed(3);
      if (progress >= 1) removeRipple(ripple);
    }
  }

  function showStaticState() {
    root.setAttribute('data-reduced', 'true');
    for (const ring of rings) ring.style.opacity = '0';
  }

  function hideStaticState() {
    root.removeAttribute('data-reduced');
  }

  // Reduced motion: stop the loop and leave the static equivalent on screen.
  function enterReducedMotion() {
    stopLoop();
    clearRipples();
    showStaticState();
  }

  function frame(time) {
    rafId = 0;
    if (destroyed || paused || !inView) {
      running = false;
      return;
    }
    if (ctx.reducedMotion) {
      enterReducedMotion();
      return;
    }

    const maxFps = Math.min(60, Math.max(1, ctx.maxFps || 60));
    const minInterval = 1000 / maxFps - 1;
    if (lastRenderTime > 0 && time - lastRenderTime < minInterval) {
      rafId = requestAnimationFrame(frame);
      return;
    }

    const delta = lastFrameTime > 0 ? Math.min(Math.max(time - lastFrameTime, 0), 100) : 0;
    lastFrameTime = time;
    lastRenderTime = time;
    elapsed += delta;

    renderAmbientRings();
    renderRipples();

    rafId = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (running || rafId || destroyed || paused || !inView) return;
    if (ctx.reducedMotion) {
      enterReducedMotion();
      return;
    }
    running = true;
    lastFrameTime = 0;
    lastRenderTime = 0;
    rafId = requestAnimationFrame(frame);
  }

  function stopLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    running = false;
  }

  // Single place that reconciles API pause, viewport visibility and reduced motion.
  function syncLoop() {
    if (destroyed) return;
    if (ctx.reducedMotion) {
      enterReducedMotion();
      return;
    }
    hideStaticState();
    if (!paused && inView) startLoop();
    else stopLoop();
  }

  // When the OS preference flips back, re-read the live ctx on the next task.
  // The platform updates ctx.reducedMotion in place around the same event.
  function onReducedMotionChange() {
    if (destroyed) return;
    if (reducedMotionTimer) clearTimeout(reducedMotionTimer);
    reducedMotionTimer = setTimeout(() => {
      reducedMotionTimer = 0;
      syncLoop();
    }, 0);
  }

  function spawnRipple(x, y, diameter) {
    if (destroyed || paused || ctx.reducedMotion) return;
    const node = document.createElement('span');
    node.className = 'br-ripple';
    rippleLayer.appendChild(node);
    ripples.push({
      node,
      x,
      y,
      diameter,
      start: elapsed,
    });
    while (ripples.length > ripplesForTier()) removeRipple(ripples[0]);
    if (!running) syncLoop();
  }

  function onPointerDown(event) {
    if (destroyed || paused) return;
    if (ctx.reducedMotion) {
      enterReducedMotion();
      return;
    }
    const rect = btn.getBoundingClientRect();
    const diameter = Math.hypot(rect.width, rect.height) * 2.2;
    spawnRipple(event.clientX - rect.left, event.clientY - rect.top, diameter);
  }

  function onClick(event) {
    // Keyboard activation (Enter/Space) reports detail === 0; pointer clicks already spawned a ripple.
    if (destroyed || paused || event.detail !== 0) return;
    if (ctx.reducedMotion) {
      enterReducedMotion();
      return;
    }
    const rect = btn.getBoundingClientRect();
    const diameter = Math.hypot(rect.width, rect.height) * 2.2;
    spawnRipple(rect.width / 2, rect.height / 2, diameter);
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (destroyed) return;
      const entry = entries[entries.length - 1];
      inView = entry.isIntersecting;
      if (inView) syncLoop();
      else stopLoop();
    },
    { threshold: 0 },
  );

  function pause() {
    if (destroyed || paused) return;
    paused = true;
    stopLoop();
  }

  function resume() {
    if (destroyed || !paused) return;
    paused = false;
    syncLoop();
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    paused = false;
    if (reducedMotionTimer) clearTimeout(reducedMotionTimer);
    reducedMotionTimer = 0;
    ctx.signal.removeEventListener('abort', destroy);
    listeners.abort();
    stopLoop();
    observer.disconnect();
    clearRipples();
    hideStaticState();
    for (const ring of rings) {
      ring.style.opacity = '0';
      ring.style.transform = '';
    }
  }

  if (ctx.signal.aborted) {
    destroyed = true;
  } else {
    ctx.signal.addEventListener('abort', destroy, { once: true });
    bind(btn, 'pointerdown', onPointerDown, { passive: true });
    bind(btn, 'click', onClick, { passive: true });
    if (reducedMotionQuery) bind(reducedMotionQuery, 'change', onReducedMotionChange);
    observer.observe(root);
    syncLoop();
  }

  return { pause, resume, destroy };
}
