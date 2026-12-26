import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative, so the same build works under /wow-keybinder/ and at the root of a later domain.
  base: './',
  plugins: [svelte()],
  test: {
    include: ['{src,scripts,tools}/**/*.test.ts'],
    allowOnly: false,
  },
});
