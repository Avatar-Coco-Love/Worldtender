// § playtest html: pure rewrite of the built index.html for the private playtest Artifact (tested in tests/pwa.test.ts).

export const PLAYTEST_TITLE = 'Worldtender playtest';
export const PLAYTEST_SEARCH = 'Playtest build of Worldtender, a realistic-looking survival and terraforming game in ' +
  'early development. A title screen with a Start button opens a drained sandy seabed with a last pool; zoom from an ' +
  'isometric overview down to a low view behind the explorer. Built with Three.js.';

/**
 * Sets the title, adds the claude:search meta right after it and drops the manifest link (an Artifact is not
 * installable). Everything else stays. Throws when the page has no <title>, so a broken build never publishes.
 * @param {string} html
 * @returns {string}
 */
export function rewritePlaytestHtml(html) {
  const title = /<title>[^<]*<\/title>/i;
  if (!title.test(html)) throw new Error('playtest: index.html has no <title>');
  const meta = `<meta name="claude:search" content="${PLAYTEST_SEARCH}">`;
  return html
    .replace(title, `<title>${PLAYTEST_TITLE}</title>\n    ${meta}`)
    .replace(/[ \t]*<link\b[^>]*\brel=["']?manifest["']?[^>]*>[ \t]*\r?\n?/gi, '');
}

export const GALLERY_SEARCH = 'Asset gallery for Worldtender, an early-development survival and terraforming game: ' +
  'every code-made model on a turntable with lighting presets, triangle and draw-call budgets, and the palette.';

/**
 * The gallery page (dist/tools/gallery.html) moved to the top of its own Artifact as index.html: asset paths lose
 * their `../`, and the claude:search meta is added after the title. Throws without a <title>.
 * @param {string} html
 * @returns {string}
 */
export function rewriteGalleryHtml(html) {
  const title = /<title>[^<]*<\/title>/i;
  if (!title.test(html)) throw new Error('gallery: gallery.html has no <title>');
  return html
    .replace(title, (t) => `${t}\n    <meta name="claude:search" content="${GALLERY_SEARCH}">`)
    .replace(/(src|href)="\.\.\/assets\//g, '$1="./assets/');
}
