// § dev style: the panel's look. Phone: a bottom sheet (thumb reach); wide screens: a dock on the right.
// Every button is at least 44 px tall (touch rule). Pads by the --wt-safe-* insets from main.ts.
export const DEV_CSS = `
.wt-dev, .wt-dev-badge, .wt-dev-perf { font: 14px/1.35 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: #f3ead8; box-sizing: border-box; }
.wt-dev *, .wt-dev-badge, .wt-dev-perf * { box-sizing: border-box; }
.wt-dev button, .wt-dev-badge { min-height: 44px; min-width: 44px; padding: 0 14px; border: 1px solid rgba(255,255,255,.22);
  border-radius: 10px; background: rgba(255,255,255,.08); color: inherit; font: inherit; font-weight: 600;
  cursor: pointer; touch-action: manipulation; }
.wt-dev button:focus-visible, .wt-dev-badge:focus-visible { outline: 3px solid #e9b44c; outline-offset: 2px; }
.wt-dev-badge { position: fixed; z-index: 30; top: max(10px, var(--wt-safe-top)); left: max(10px, var(--wt-safe-left));
  background: #b8462e; border-color: #e9b44c; letter-spacing: .08em;
  font: 700 13px/1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.wt-dev { position: fixed; z-index: 31; display: flex; flex-direction: column; background: rgba(13,22,31,.94);
  -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); left: 0; right: 0; bottom: 0; height: 58vh;
  border-radius: 16px 16px 0 0; border-top: 1px solid rgba(255,255,255,.2);
  padding: 8px max(10px, var(--wt-safe-right)) max(10px, var(--wt-safe-bottom)) max(10px, var(--wt-safe-left)); }
/* Wide screens, and phones on their side (a bottom sheet there would leave the body a few px tall): dock right. */
@media (min-width: 760px), (max-height: 500px) and (min-width: 500px) {
  .wt-dev { left: auto; top: 0; width: min(380px, 62vw); height: auto; border-radius: 0; border-top: 0;
    border-left: 1px solid rgba(255,255,255,.2); padding-top: max(10px, var(--wt-safe-top)); }
}
.wt-dev[hidden], .wt-dev-perf[hidden], .wt-dev-safe[hidden] { display: none; }
.wt-dev-head { display: flex; align-items: center; gap: 8px; }
.wt-dev-head h2 { flex: 1; margin: 0; font-size: 16px; }
.wt-dev-head small { opacity: .7; font-weight: 400; }
/* Tabs keep their size and the row scrolls sideways (they squashed into each other at 320 px, B-015); the padding
   leaves room for the focus ring, which the scrolling row would otherwise cut off. */
.wt-dev-head, .wt-dev-tabs { flex: none; }
.wt-dev-tabs { display: flex; gap: 6px; margin: 3px 0; padding: 5px; overflow-x: auto; scrollbar-width: none; }
.wt-dev-tabs button { flex: none; }
.wt-dev-tabs button[aria-selected="true"] { background: #e9b44c; color: #1d2b3a; border-color: #e9b44c; }
.wt-dev-body { flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch; padding-right: 2px; }
.wt-dev-row { display: flex; align-items: center; gap: 10px; padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,.08); }
.wt-dev-row > div { flex: 1; }
.wt-dev-row p { margin: 2px 0 0; opacity: .7; font-size: 13px; }
.wt-dev button[role="switch"] { min-width: 64px; }
.wt-dev button[role="switch"][aria-checked="true"] { background: #3f8f5a; border-color: #8fd19e; }
.wt-dev-actions { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0; }
.wt-dev-log { margin: 0; padding: 0; list-style: none; font: 12px/1.4 ui-monospace, Menlo, Consolas, monospace; }
.wt-dev-log li { padding: 4px 0; border-bottom: 1px solid rgba(255,255,255,.06); overflow-wrap: anywhere; }
.wt-dev-log .warn { color: #f0c96a; } .wt-dev-log .error { color: #ff8f7a; }
.wt-dev-log small { display: block; opacity: .6; }
.wt-dev-grid { display: grid; grid-template-columns: auto 1fr; gap: 4px 14px; margin: 4px 0 8px;
  font: 13px/1.4 ui-monospace, Menlo, Consolas, monospace; }
.wt-dev-link { display: inline-flex; align-items: center; min-height: 44px; margin: 6px 0; color: #e9b44c; font-weight: 600; }
.wt-dev-perf { position: fixed; z-index: 29; top: max(10px, var(--wt-safe-top)); right: max(10px, var(--wt-safe-right));
  padding: 6px 8px; border-radius: 8px; background: rgba(13,22,31,.78); pointer-events: none;
  font: 12px/1.3 ui-monospace, Menlo, Consolas, monospace; }
.wt-dev-perf canvas, .wt-dev canvas { display: block; margin-top: 4px; }
.wt-dev-safe { position: fixed; z-index: 28; pointer-events: none; border: 2px dashed #e9b44c;
  top: var(--wt-safe-top); right: var(--wt-safe-right); bottom: var(--wt-safe-bottom); left: var(--wt-safe-left); }
.wt-dev-water { display: flex; flex-direction: column; gap: 4px; }
.wt-dev-water-text, .wt-dev-speed-text { white-space: pre-line; font: 12px/1.4 ui-monospace, Menlo, Consolas, monospace; }
.wt-dev-water input[type="range"] { width: 100%; height: 44px; margin: 0; accent-color: #e9b44c; }
.wt-dev button[role="radio"][aria-checked="true"] { background: #e9b44c; color: #1d2b3a; border-color: #e9b44c; }
.wt-dev-map-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-start; }
.wt-dev-map canvas { width: min(100%, 220px); aspect-ratio: 1; image-rendering: pixelated; border-radius: 6px;
  cursor: crosshair; touch-action: manipulation; margin: 0; }
.wt-dev-map canvas:focus-visible { outline: 3px solid #e9b44c; outline-offset: 2px; }
.wt-dev-map-side { flex: 1; min-width: 110px; display: flex; flex-direction: column; gap: 6px; }
.wt-dev-map .wt-dev-actions button { padding: 0 10px; }
/* The layer row stays whole at the top while the tab scrolls (it slid under the tab row, cut in half, B-015). */
.wt-dev-map > .wt-dev-actions { position: sticky; top: 0; z-index: 1; margin: 0 0 8px; padding: 4px 0 6px;
  background: rgb(13,22,31); }
.wt-dev-tile { grid-template-columns: auto 1fr auto 1fr; gap: 0 8px; font-size: 12px; }
.wt-dev-tile b { white-space: nowrap; }
`;
