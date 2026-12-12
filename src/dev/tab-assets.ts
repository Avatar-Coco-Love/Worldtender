// § assets tab: the asset viewer inside the dev panel (T2), plus a link to the standalone gallery page.
import { createViewer } from './viewer';
import type { DevTab } from './panel';

export const GALLERY_PATH = './tools/gallery.html';

export const assetsTab: DevTab = {
  id: 'assets',
  label: 'Assets',
  mount(body) {
    const viewer = createViewer(body, { compact: true });
    const link = document.createElement('a');
    link.href = GALLERY_PATH;
    link.target = '_blank';
    link.rel = 'noopener';
    link.className = 'wt-dev-link';
    link.textContent = 'Open the gallery page';
    body.appendChild(link);
    return () => { viewer.dispose(); link.remove(); };
  },
};
