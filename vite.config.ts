import { svelte } from '@sveltejs/vite-plugin-svelte';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

// Pages can't send headers, so the policy is a tag (ADR 0002). Only in the build: the dev server
// needs inline styles.
const contentSecurityPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content: [
          "default-src 'none'",
          "script-src 'self'",
          "style-src 'self'",
          "img-src 'self' data:",
          "font-src 'self'",
          "connect-src 'self'",
          "base-uri 'none'",
          "form-action 'none'",
        ].join('; '),
      },
      injectTo: 'head-prepend',
    },
  ],
};

export default defineConfig({
  // Relative, so the same build works under /wow-keybinder/ and at the root of a later domain.
  base: './',
  plugins: [svelte(), contentSecurityPolicy],
  test: {
    include: ['{src,scripts,tools}/**/*.test.ts'],
    allowOnly: false,
  },
});
