// § gallery page: the asset viewer on its own page (tools/gallery.html), for reviewing the look on a phone and
// publishing as its own Artifact (`npm run gallery`). Same code as the dev panel's Assets tab, none of the game.
import { createViewer, type ViewerHandle } from './viewer';
import { showShot } from './catalogue-shot';

declare global {
  interface Window { __wtGallery?: ViewerHandle }
}

// ?shot=<kind>: one building piece alone for the base catalogue (npm run catalogue, Build 53), no gallery.
const shot = new URLSearchParams(location.search).get('shot');
const page = document.createElement('style');
page.textContent = 'html,body{margin:0;background:#1d2b3a;-webkit-tap-highlight-color:transparent}' +
  'main{max-width:760px;margin:0 auto;padding:max(10px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right))' +
  ' max(16px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));color:#f3ead8;' +
  'font:14px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
  'header{display:flex;align-items:baseline;gap:8px;margin:0 0 8px}h1{margin:0;font-size:18px}header small{opacity:.7}';
document.head.appendChild(page);

const root = document.getElementById('gallery') ?? document.body;
/** The gallery itself: a title line and the viewer. */
function showGallery(): void {
  const head = document.createElement('header');
  const h1 = document.createElement('h1');
  h1.textContent = 'Worldtender asset gallery';
  const v = document.createElement('small');
  v.textContent = `v${__WT_VERSION__}`;
  head.append(h1, v);
  root.appendChild(head);
  // Debug handle for tests: select(), setLight(), state().
  window.__wtGallery = createViewer(root);
}
if (shot) showShot(root, shot);
else showGallery();
