/**
 * Turno único de canvas/WebGL (plan Fase 1, §3.2).
 *
 * Garantiza que solo una demo con `canvas: true` tenga el turno: al concederlo
 * a otra, la anterior recibe `onRevoked` antes de que `acquireCanvas` retorne.
 * Solo lo usa el controlador de tarjetas; las demos no lo importan (D2, D9).
 */

export interface CanvasLease {
  readonly owner: string;
  readonly active: boolean;
  release(): void;
}

interface InternalLease {
  owner: string;
  onRevoked: () => void;
  active: boolean;
}

let currentLease: InternalLease | null = null;
const listeners = new Set<(owner: string | null) => void>();

function notifyOwnerChange(owner: string | null): void {
  for (const listener of Array.from(listeners)) {
    try {
      listener(owner);
    } catch (error) {
      console.error('[canvas-gate] owner listener error', error);
    }
  }
}

function createPublicLease(lease: InternalLease): CanvasLease {
  return {
    get owner(): string {
      return lease.owner;
    },
    get active(): boolean {
      return lease.active;
    },
    release(): void {
      if (!lease.active) return;
      lease.active = false;
      if (currentLease === lease) {
        currentLease = null;
        notifyOwnerChange(null);
      }
    },
  };
}

export function acquireCanvas(owner: string, onRevoked: () => void): CanvasLease {
  const previous = currentLease;
  if (previous !== null && previous.active && previous.owner === owner) {
    return createPublicLease(previous);
  }

  const lease: InternalLease = { owner, onRevoked, active: true };
  currentLease = lease;
  if (previous !== null) {
    previous.active = false;
  }
  notifyOwnerChange(owner);

  // El nuevo lease ya está activo antes de avisar al anterior. Si `onRevoked`
  // reentra en el gate, gana la última adquisición y los leases anteriores
  // quedan inactivos. Un error se propaga tras dejar el estado consistente.
  if (previous !== null) {
    previous.onRevoked();
  }

  return createPublicLease(lease);
}

export function currentCanvasOwner(): string | null {
  return currentLease !== null && currentLease.active ? currentLease.owner : null;
}

export function subscribeCanvasOwner(listener: (owner: string | null) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
