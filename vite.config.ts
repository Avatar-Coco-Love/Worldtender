// § config: Vite build. VERSION is read once and injected as __WT_VERSION__.
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

const version = readFileSync(new URL('./VERSION', import.meta.url), 'utf8').trim();

export default defineConfig({
  // Relative paths so the build works under /Worldtender/ on Pages and inside a playtest Artifact.
  base: './',
  define: { __WT_VERSION__: JSON.stringify(version) },
  build: { target: 'es2022', chunkSizeWarningLimit: 1000 },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    reporters: ['./tests/reporter.ts'],
  },
});
