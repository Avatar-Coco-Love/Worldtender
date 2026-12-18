// § camera settings panel (D-119, Build 54): a sheet opened from the View card's Settings button or key C. Follow
// behind me on/off, follow speed, turn speed (drags, keys, the fling), invert a sideways or an up-down drag, and zoom
// in indoors. Every change applies and is stored at once (`wt.camera`). Touch targets ≥ 48 px; Escape, Done or key C
// closes; left and right arrows move within a speed row. Scrolls on a phone on its side.
import { SPEEDS, SPEED_LABELS, type CameraSettings, type Speed } from '../render/camera-settings';

const CSS = `
.wt-cam-sheet { position: fixed; left: 50%; bottom: max(16px, var(--wt-safe-bottom)); transform: translateX(-50%);
  width: min(360px, calc(100vw - 24px)); max-height: calc(100dvh - 32px); overflow-y: auto; box-sizing: border-box;
  padding: 14px; border-radius: 16px; z-index: 8; background: rgba(15,26,36,.92); color: #f3ead8;
  border: 1px solid rgba(255,255,255,.2); font: 15px/1.3 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
.wt-cam-sheet[hidden] { display: none; }
.wt-cam-sheet h2 { margin: 0 0 10px; font-size: 17px; }
.wt-cam-sheet button { min-height: 48px; border-radius: 12px; border: 1px solid rgba(255,255,255,.22);
  background: rgba(255,255,255,.06); color: inherit; font: inherit; cursor: pointer; touch-action: manipulation; }
.wt-cam-sheet button:focus-visible { outline: 3px solid #f3ead8; outline-offset: 2px; }
.wt-cam-sheet .sw { display: flex; width: 100%; align-items: center; justify-content: space-between; gap: 10px;
  margin: 0 0 8px; padding: 8px 12px; text-align: left; }
.wt-cam-sheet .sw i { font-style: normal; flex: none; min-width: 40px; padding: 3px 8px; border-radius: 10px;
  text-align: center; font-size: 13px; font-weight: 600; background: rgba(255,255,255,.1); }
.wt-cam-sheet .sw[aria-checked="true"] { border-color: #e0b072; }
.wt-cam-sheet .sw[aria-checked="true"] i { background: #e0b072; color: #1b2630; }
.wt-cam-sheet .row { margin: 0 0 8px; }
.wt-cam-sheet .row > span { display: block; margin: 2px 0 6px; font-size: 14px; opacity: .85; }
.wt-cam-sheet .seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.wt-cam-sheet .seg button[aria-checked="true"] { border-color: #e0b072; background: rgba(224,176,114,.2); font-weight: 600; }
.wt-cam-sheet .done { display: block; width: 100%; margin: 4px 0 0; font-weight: 600; }
`;

/** What the panel edits: the stored settings and a way to change some of them (stored at once). */
export interface CameraPanelTarget { cameraSettings: CameraSettings; setCameraSettings(patch: Partial<CameraSettings>): void }

export interface CameraPanel { sheet: HTMLElement; open(): void; close(): void; toggle(): void }

type Flag = 'follow' | 'invertTurn' | 'invertTilt' | 'indoorZoom';
type SpeedKey = 'followSpeed' | 'turnSpeed';
/** The rows, top to bottom (wording Claude-led). */
const ROWS: ({ flag: Flag; label: string } | { speed: SpeedKey; label: string })[] = [
  { flag: 'follow', label: 'Follow behind me' },
  { speed: 'followSpeed', label: 'Follow speed' },
  { speed: 'turnSpeed', label: 'Turn speed (drag and keys)' },
  { flag: 'invertTurn', label: 'Invert sideways drag' },
  { flag: 'invertTilt', label: 'Invert up-down drag' },
  { flag: 'indoorZoom', label: 'Zoom in indoors' },
];
const OPEN_KEY = 'c';

/** Adds the panel to `parent`. `active()`: the game has started (key C works then). `onClose`: focus goes back. */
export function showCameraPanel(parent: HTMLElement, target: CameraPanelTarget, active: () => boolean, onClose?: () => void): CameraPanel {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const sheet = document.createElement('div');
  sheet.className = 'wt-cam-sheet';
  sheet.hidden = true;
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-label', 'Camera settings');
  sheet.innerHTML = '<h2>Camera</h2>';
  const marks: (() => void)[] = [];
  for (const r of ROWS) {
    if ('flag' in r) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sw';
      b.setAttribute('role', 'switch');
      b.setAttribute('aria-label', r.label);
      b.innerHTML = `<span>${r.label}</span><i aria-hidden="true"></i>`;
      const mark = (): void => {
        const on = target.cameraSettings[r.flag];
        b.setAttribute('aria-checked', String(on));
        (b.lastElementChild as HTMLElement).textContent = on ? 'On' : 'Off';
      };
      b.addEventListener('click', () => { target.setCameraSettings({ [r.flag]: !target.cameraSettings[r.flag] }); mark(); });
      marks.push(mark);
      sheet.appendChild(b);
      continue;
    }
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `<span>${r.label}</span>`;
    const seg = document.createElement('div');
    seg.className = 'seg';
    seg.setAttribute('role', 'radiogroup');
    seg.setAttribute('aria-label', r.label);
    const pick = (v: Speed): void => { target.setCameraSettings({ [r.speed]: v }); mark(); };
    const buttons = SPEEDS.map((v) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.dataset.speed = v;
      b.textContent = SPEED_LABELS[v];
      b.addEventListener('click', () => pick(v));
      seg.appendChild(b);
      return b;
    });
    const mark = (): void => {
      for (const b of buttons) {
        const on = b.dataset.speed === target.cameraSettings[r.speed];
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1; // one stop per group; arrows move within it
      }
    };
    seg.addEventListener('keydown', (e) => {
      const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (i < 0 || !d) return;
      e.preventDefault();
      const n = Math.max(0, Math.min(buttons.length - 1, i + d));
      pick(SPEEDS[n]);
      buttons[n].focus();
    });
    marks.push(mark);
    row.appendChild(seg);
    sheet.appendChild(row);
  }
  const done = document.createElement('button');
  done.type = 'button';
  done.className = 'done';
  done.textContent = 'Done';
  sheet.appendChild(done);
  parent.appendChild(sheet);

  const open = (): void => {
    for (const m of marks) m();
    sheet.hidden = false;
    (sheet.querySelector('button') as HTMLButtonElement).focus();
  };
  const close = (): void => { if (sheet.hidden) return; sheet.hidden = true; onClose?.(); };
  const toggle = (): void => (sheet.hidden ? open() : close());
  done.addEventListener('click', close);
  sheet.addEventListener('keydown', (e) => {
    e.stopPropagation(); // keys here work the panel; they must not also walk or turn the view
    if (e.key === 'Escape' || e.key.toLowerCase() === OPEN_KEY) { e.preventDefault(); close(); }
  });
  document.addEventListener('pointerdown', (e) => {
    const t = e.target as Node | null;
    if (!sheet.hidden && t && !sheet.contains(t)) close();
  }, true);
  window.addEventListener('keydown', (e) => {
    if (!active() || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target as HTMLElement | null;
    if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    if (e.key.toLowerCase() === OPEN_KEY) toggle();
  });
  return { sheet, open, close, toggle };
}
