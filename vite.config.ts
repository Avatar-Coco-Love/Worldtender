// § config: Vite build. VERSION is read once and injected as __WT_VERSION__.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vitest/config';
import { serviceWorkerSource } from './src/pwa/sw-source.ts';

const version = readFileSync(new URL('./VERSION', import.meta.url), 'utf8').trim();

// § service worker: after the build is written, list every file in the output folder and write sw.js.
function listFiles(dir: string, root = dir): string[] {
  return readdirSync(dir).flatMap((name) => {
    const abs = join(dir, name);
    return statSync(abs).isDirectory() ? listFiles(abs, root) : [relative(root, abs)];
  });
}

function serviceWorker(): Plugin {
  let outDir = 'dist';
  return {
    name: 'wt-service-worker',
    apply: 'build',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir); },
    closeBundle() { writeFileSync(join(outDir, 'sw.js'), serviceWorkerSource(version, listFiles(outDir))); },
  };
}

export default defineConfig({
  // Relative paths so the build works under /Worldtender/ on Pages and inside a playtest Artifact.
  base: './',
  define: { __WT_VERSION__: JSON.stringify(version) },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1000,
    // Two pages: the game, and the asset gallery (devtools.md, T2), which shares the viewer code with the dev panel.
    rolldownOptions: { input: { index: 'index.html', gallery: 'tools/gallery.html' } },
  },
  plugins: [serviceWorker()],
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    reporters: ['./tests/reporter.ts'],
  },
});
