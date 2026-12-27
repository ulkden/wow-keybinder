// The lint rules that enforce CLAUDE.md. Later config blocks replace earlier ones, so gaps are easy to make.
import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

const eslint = new ESLint();
const rules = async (filePath: string, code: string) => {
  const [result] = await eslint.lintText(code, { filePath });
  return result?.messages.map((message) => message.ruleId ?? message.message) ?? [];
};

// The first lint of TypeScript and of Svelte loads the config, parsers and plugins, which can outlast
// a test's timeout on a slow machine.
beforeAll(async () => {
  await rules('src/core/a.ts', '');
  await rules('src/core/a.svelte.ts', '');
  await rules('src/core/A.svelte', '');
}, 60_000);

describe('src/core is pure', () => {
  it.each([
    ['document.title = "x";', 'no-restricted-globals'],
    ['globalThis.document.title = "x";', 'no-restricted-globals'],
    ['localStorage.clear();', 'no-restricted-globals'],
    ['void fetch("x");', 'no-restricted-globals'],
    ['void globalThis.fetch("x");', 'no-restricted-globals'],
    ['export const a = $state(1);', 'no-restricted-globals'],
    ['import { mount } from "svelte"; mount();', 'no-restricted-imports'],
    ['export { writable } from "svelte/store";', 'no-restricted-imports'],
    ['import { a } from "../ui/a"; a();', 'no-restricted-imports'],
    ['export const a = await import("svelte");', 'no-restricted-syntax'],
  ])('refuses %s', async (code, rule) => {
    expect(await rules('src/core/a.ts', code)).toContain(rule);
  });

  it('refuses Svelte files', async () => {
    expect(await rules('src/core/a.svelte.ts', 'export const a = 1;')).toEqual([
      'no-restricted-syntax',
    ]);
    expect(await rules('src/core/A.svelte', '<p>a</p>')).toContain('no-restricted-syntax');
  });

  it('allows what Node and browsers share', async () => {
    const code = 'export const a = new TextEncoder().encode(btoa("x"));';
    expect(await rules('src/core/a.ts', code)).toEqual([]);
  });
});

describe('the rest of src', () => {
  it.each([
    ['localStorage.clear();', 'no-restricted-globals'],
    ['window.sessionStorage.clear();', 'no-restricted-properties'],
    ['document.cookie = "a";', 'no-restricted-properties'],
    ['new BroadcastChannel("a").close();', 'no-restricted-globals'],
    ['document.body.innerHTML = "a";', 'no-restricted-syntax'],
    ['document.body["outerHTML"] = "a";', 'no-restricted-syntax'],
    ['document.body.insertAdjacentHTML("beforeend", "a");', 'no-restricted-syntax'],
  ])('refuses %s', async (code, rule) => {
    expect(await rules('src/ui/a.ts', code)).toContain(rule);
  });

  it.each([
    ['{@html a}', 'svelte/no-at-html-tags'],
    ['<div contenteditable="true" bind:innerHTML={a}></div>', 'no-restricted-syntax'],
    ['<iframe title="a" srcdoc={a}></iframe>', 'no-restricted-syntax'],
  ])('refuses %s in a component', async (markup, rule) => {
    const code = `<script lang="ts">let a = $state('x');</script>\n${markup}\n`;
    expect(await rules('src/ui/A.svelte', code)).toContain(rule);
  });

  it('allows ordinary browser code', async () => {
    expect(await rules('src/ui/a.ts', 'document.title = new URL(location.href).hash;')).toEqual([]);
  });
});
