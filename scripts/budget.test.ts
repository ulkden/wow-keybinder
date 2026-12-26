import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { initialBytes, initialScripts } from './budget.ts';

const size = (code: string) => gzipSync(code).length;
const reader = (files: Record<string, string>) => (path: string) => {
  const code = files[path];
  if (code === undefined) throw new Error(`no file ${path}`);
  return code;
};

describe('initialScripts', () => {
  it('finds scripts and preloads, and leaves out stylesheets', () => {
    const html = `<link rel="stylesheet" href="./assets/a.css">
      <link rel="modulepreload" crossorigin href="./assets/b.js">
      <script type="module" crossorigin src="./assets/a.js"></script>`;
    expect(initialScripts(html)).toEqual(['assets/b.js', 'assets/a.js']);
  });

  it.each(['/assets/a.js', 'https://cdn.example/a.js', '//cdn.example/a.js'])(
    'refuses %s',
    (url) => {
      expect(() => initialScripts(`<script src="${url}"></script>`)).toThrow('not a relative path');
    },
  );

  it('refuses a page without scripts, so that a check of nothing never passes', () => {
    expect(() => initialScripts('<p>hello</p>')).toThrow('loads no script');
  });
});

describe('initialBytes', () => {
  it('adds up static imports once each and leaves out dynamic ones', () => {
    const files = {
      'assets/a.js': 'import{x as y}from"./b.js";import"./c.js";import("./later.js");y()',
      'assets/b.js': 'export*from"./c.js";export const x=()=>1',
      'assets/c.js': 'export const z=2',
    };
    const total = initialBytes('<script src="./assets/a.js"></script>', reader(files));
    expect(total).toBe(Object.values(files).reduce((sum, code) => sum + size(code), 0));
  });
});
