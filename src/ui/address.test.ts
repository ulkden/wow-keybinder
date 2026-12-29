import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { EMPTY_LAYOUT, setClass } from '../core/layout.ts';

let readAddress: typeof import('./address.ts').readAddress;
/** Gives the page this address. */
const go = (hash: string) => vi.stubGlobal('location', { hash });

// Each test loads the page anew.
beforeEach(async () => {
  vi.resetModules();
  ({ readAddress } = await import('./address.ts'));
});
afterEach(() => vi.unstubAllGlobals());

it.each([
  ['no text', '', { ok: true, layout: EMPTY_LAYOUT }],
  ['a layout', '#BBIFA', { ok: true, layout: setClass(EMPTY_LAYOUT, 8) }],
  ['a newer link', '#CBAFA', { ok: false, reason: 'newer' }],
  ['a damaged link', '#BBAFB', { ok: false, reason: 'damaged' }],
])('reads %s, once', (_, hash, result) => {
  go(hash);
  expect(readAddress()).toEqual(result);
  expect(readAddress()).toBeUndefined();
});

it('reads each new text, also one from before', () => {
  for (const [hash, ok] of [
    ['', true],
    ['#BBAFB', false],
    ['#BBIFA', true],
    ['#BBAFB', false],
    ['', true],
  ] as const) {
    go(hash);
    expect(readAddress()?.ok, hash).toBe(ok);
  }
});
