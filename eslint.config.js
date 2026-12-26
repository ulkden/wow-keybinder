import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';
import svelteConfig from './svelte.config.js';

// N2 in CLAUDE.md: the link is the only save, and nothing passes between tabs.
const storage = [
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'cookieStore',
  'caches',
  'BroadcastChannel',
  'SharedWorker',
];
// Node has these too, so they need naming to be kept out of src/core.
const impure = [...storage, 'fetch', 'WebSocket', 'EventSource'];
const browserObjects = ['window', 'globalThis', 'self', 'document'];
const runes = ['$state', '$derived', '$effect', '$props', '$bindable', '$inspect'];

// N3 in CLAUDE.md: text from a link is never markup.
const markupNames =
  '/^(innerHTML|outerHTML|insertAdjacentHTML|setHTMLUnsafe|createContextualFragment|srcdoc)$/';
const markup = [
  `MemberExpression[property.name=${markupNames}]`,
  `MemberExpression[property.value=${markupNames}]`,
  `SvelteDirective[key.name.name=${markupNames}]`,
  `SvelteAttribute[key.name=${markupNames}]`,
].map((selector) => ({ selector, message: 'Text is never inserted as markup (N3).' }));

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
      'svelte/no-at-html-tags': 'error',
      'no-restricted-syntax': ['error', ...markup],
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
          .concat('globalThis')
          .map((name) => ({ name, message: 'src/core is pure: no DOM, storage or network.' })),
        ...runes.map((name) => ({ name, message: 'src/core has no Svelte.' })),
      ],
      'no-restricted-imports': ['error', { patterns: ['svelte', 'svelte/*', '**/ui/**'] }],
      'no-restricted-syntax': [
        'error',
        ...markup,
        { selector: 'ImportExpression', message: 'src/core uses static imports only.' },
      ],
    },
  },
  {
    files: ['src/core/**/*.svelte', 'src/core/**/*.svelte.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: 'Program', message: 'src/core has no Svelte files.' },
      ],
    },
  },
  {
    files: ['scripts/**', 'e2e/**', '*.config.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
);
