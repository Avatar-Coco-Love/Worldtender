// § viewer style: the asset viewer's look, the same in the dev panel and on the gallery page. Every button is at
// least 44 px (touch rule). Portrait first: the turntable on top, controls under it, thumbnails wrap.
export const VIEWER_CSS = `
.wt-av { font: 14px/1.35 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #f3ead8; }
.wt-av * { box-sizing: border-box; }
.wt-av button { min-height: 44px; min-width: 44px; padding: 0 12px; border: 1px solid rgba(255,255,255,.22);
  border-radius: 10px; background: rgba(255,255,255,.08); color: inherit; font: inherit; font-weight: 600;
  cursor: pointer; touch-action: manipulation; }
.wt-av button:focus-visible, .wt-av canvas:focus-visible { outline: 3px solid #e9b44c; outline-offset: 2px; }
.wt-av button[aria-checked="true"], .wt-av button[aria-pressed="true"] { background: #e9b44c; color: #1d2b3a;
  border-color: #e9b44c; }
.wt-av button[hidden] { display: none; }
.wt-av-stage { position: relative; height: 40vh; min-height: 200px; border-radius: 12px; overflow: hidden;
  background: #0d161f; }
.wt-av.compact .wt-av-stage { height: 30vh; min-height: 170px; }
.wt-av-stage canvas { display: block; width: 100%; height: 100%; touch-action: none; }
.wt-av-title { margin: 8px 0 4px; font-weight: 700; font-size: 15px; }
.wt-av-budget { position: relative; height: 28px; border-radius: 8px; background: rgba(255,255,255,.1); overflow: hidden; }
.wt-av-budget span { position: relative; display: block; padding: 0 8px; line-height: 28px; font-size: 12px;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.wt-av-fill { position: absolute; inset: 0 auto 0 0; background: #3f8f5a; }
.wt-av-budget[data-level="near"] .wt-av-fill { background: #a8822c; }
.wt-av-budget[data-level="over"] .wt-av-fill { background: #b8462e; }
.wt-av-facts { margin: 4px 0; font: 12px/1.4 ui-monospace, Menlo, Consolas, monospace; opacity: .85; }
.wt-av-note { margin: 2px 0 6px; font-size: 14px; line-height: 1.35; }
.wt-av-swatches { display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: 12px; }
.wt-av-swatch { display: inline-flex; align-items: center; gap: 4px; }
.wt-av i { display: inline-block; width: 14px; height: 14px; border-radius: 4px; border: 1px solid rgba(255,255,255,.4); }
.wt-av-row { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
.wt-av h3 { margin: 10px 0 4px; font-size: 13px; text-transform: uppercase; letter-spacing: .06em; opacity: .75; }
.wt-av-thumbs { display: flex; flex-wrap: wrap; gap: 8px; }
.wt-av .wt-av-thumb { display: flex; flex-direction: column; align-items: center; gap: 2px; width: 96px; padding: 4px;
  font-size: 12px; font-weight: 600; }
.wt-av-thumb img { width: 84px; height: 84px; border-radius: 8px; background: rgba(255,255,255,.06); }
.wt-av-palette p { margin: 0 0 6px; font-size: 12px; opacity: .75; }
.wt-av-pal { display: grid; grid-template-columns: 18px 90px 70px 1fr; gap: 8px; align-items: center; padding: 3px 0;
  font-size: 12px; border-bottom: 1px solid rgba(255,255,255,.06); }
`;
