import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';
import svelteConfig from './svelte.config.js';

// N2 in CLAUDE.md: the link is the only save.
const storage = ['localStorage', 'sessionStorage', 'indexedDB', 'cookieStore'];
// Node has these too, so they need naming to be kept out of src/core.
const impure = [...storage, 'fetch', 'WebSocket', 'EventSource', 'BroadcastChannel'];
const browserObjects = ['window', 'globalThis', 'self', 'document'];

export default defineConfig(
  globalIgnores(['dist/', 'coverage/', 'playwright-report/', 'test-results/']),
  js.configs.recommended,
  ts.configs.recommended,
  svelte.configs.recommended,
  prettier,
  svelte.configs.prettier,
  {
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: {
      parserOptions: { extraFileExtensions: ['.svelte'], parser: ts.parser, svelteConfig },
    },
  },
  {
    files: ['src/**'],
    languageOptions: { globals: globals.browser },
    rules: {
      // N3: text from a link is never markup.
      'svelte/no-at-html-tags': 'error',
      'no-restricted-globals': [
        'error',
        ...storage.map((name) => ({ name, message: 'The link is the only save (N2).' })),
      ],
      'no-restricted-properties': [
        'error',
        ...browserObjects.flatMap((object) =>
          [...storage, 'cookie'].map((property) => ({
            object,
            property,
            message: 'The link is the only save (N2).',
          })),
        ),
      ],
    },
  },
  {
    // src/core is pure TypeScript: no DOM, storage, network or Svelte.
    files: ['src/core/**'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...Object.keys(globals.browser)
          .filter((name) => !(name in globals['shared-node-browser']) || impure.includes(name))
          .map((name) => ({ name, message: 'src/core is pure: no DOM, storage or network.' })),
      ],
      'no-restricted-imports': ['error', { patterns: ['svelte', 'svelte/*', '**/ui/**'] }],
    },
  },
  {
    files: ['scripts/**', '*.config.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
);
