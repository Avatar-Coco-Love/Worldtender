// § register: installs the service worker for offline play. Fails silently wherever it cannot run
// (dev server, file://, sandboxed or framed pages such as the playtest Artifact, old browsers).

export interface SwEnv {
  /** location.protocol, e.g. "https:". */
  protocol: string;
  /** self.origin; "null" on a sandboxed page without allow-same-origin. */
  origin: string;
  /** True when the page runs inside any frame. */
  framed: boolean;
  /** 'serviceWorker' in navigator. */
  hasServiceWorker: boolean;
  /** Vite dev server (no built sw.js there). */
  dev: boolean;
}

/** Pure check: register only on a top-level http(s) page with a real origin. */
export function canRegister(env: SwEnv): boolean {
  return env.hasServiceWorker && !env.dev && !env.framed && env.origin !== 'null' &&
    (env.protocol === 'https:' || env.protocol === 'http:');
}

function readEnv(): SwEnv {
  let framed = true;
  try { framed = window.self !== window.top; } catch { /* cross-origin parent: framed */ }
  return {
    protocol: location.protocol,
    origin: String(self.origin),
    framed,
    hasServiceWorker: 'serviceWorker' in navigator,
    dev: import.meta.env.DEV,
  };
}

export function registerServiceWorker(): void {
  try {
    if (!canRegister(readEnv())) return;
    navigator.serviceWorker.register('./sw.js').catch(() => { /* offline play is a bonus, never an error */ });
  } catch {
    // SecurityError and friends: stay silent.
  }
}
