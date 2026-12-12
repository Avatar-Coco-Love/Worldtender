// § framed: true when the page runs inside any frame (e.g. the playtest Artifact), or the parent is cross-origin.
export function isFramed(): boolean {
  try { return window.self !== window.top; } catch { return true; }
}
