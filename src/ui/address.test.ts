import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_LAYOUT, setClass, stepMouseButtons } from '../core/layout.ts';
import { isTooLong, linkTo } from './address.ts';

let readAddress: typeof import('./address.ts').readAddress;
let writeAddress: typeof import('./address.ts').writeAddress;
/** Gives the page this address. */
const go = (hash: string) => vi.stubGlobal('location', { hash });

// Each test loads the page anew.
beforeEach(async () => {
  vi.resetModules();
  ({ readAddress, writeAddress } = await import('./address.ts'));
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

it('makes the link from the layout and not from the address, which can be behind', () => {
  vi.stubGlobal('location', {
    origin: 'https://example.com',
    pathname: '/keys/',
    search: '?from=chat',
    hash: '#BBIGA',
    href: 'https://example.com/keys/?from=chat#BBIGA',
  });
  expect(linkTo(setClass(EMPTY_LAYOUT, 8))).toBe('https://example.com/keys/#BBIFA');
});

it('calls a link too long from 1,901 characters on', () => {
  expect(isTooLong('x'.repeat(1900))).toBe(false);
  expect(isTooLong('x'.repeat(1901))).toBe(true);
});

describe('writing', () => {
  const MAGE = setClass(EMPTY_LAYOUT, 8); // BBIFA
  const MORE = stepMouseButtons(MAGE, 1); // BBIGA
  const MOST = stepMouseButtons(MORE, 1); // BBIHA
  /** How the browser takes the next writes */
  let browser: 'obeys' | 'throws' | 'does nothing';
  /** Only these are refused. */
  let refused: string[];
  let calls: unknown[][];

  beforeEach(() => {
    vi.useFakeTimers();
    browser = 'obeys';
    refused = ['push', 'replace'];
    calls = [];
    const call =
      (name: string) =>
      (...args: [unknown, string, string]) => {
        calls.push([name, ...args]);
        if (browser === 'obeys' || !refused.includes(name)) go(args[2]);
        else if (browser === 'throws') throw new DOMException('Too many calls', 'SecurityError');
      };
    vi.stubGlobal('history', { pushState: call('push'), replaceState: call('replace') });
    go('');
    readAddress();
  });
  afterEach(() => {
    expect(vi.getTimerCount()).toBe(0); // no test leaves a write behind
    vi.useRealTimers();
  });

  it('replaces the address, or adds a step, and knows what it wrote', () => {
    writeAddress(MAGE);
    expect(readAddress()).toBeUndefined();
    writeAddress(MORE, true);
    expect(readAddress()).toBeUndefined();
    expect(calls).toEqual([
      ['replace', null, '', '#BBIFA'],
      ['push', null, '', '#BBIGA'],
    ]);
  });

  it('does not write the text that is there', () => {
    go('#BBIFA');
    readAddress();
    writeAddress(MAGE);
    writeAddress(MAGE, true);
    expect(calls).toEqual([]);
  });

  it('leaves a link that the page has not read yet', () => {
    go('#BBAFB');
    writeAddress(MAGE);
    expect(calls).toEqual([]);
    expect(readAddress()).toEqual({ ok: false, reason: 'damaged' });
  });

  describe.each(['throws', 'does nothing'] as const)('when the browser %s', (refusal) => {
    beforeEach(() => {
      browser = refusal;
    });

    it.each([
      ['replace', false],
      ['push', true],
    ])('tries again each second, with the same call: %s', (name, push) => {
      writeAddress(MAGE, push);
      vi.advanceTimersByTime(2000);
      expect(location.hash).toBe('');
      browser = 'obeys';
      vi.advanceTimersByTime(999);
      expect(calls).toHaveLength(3);
      vi.advanceTimersByTime(1);
      expect(location.hash).toBe('#BBIFA');
      expect(calls).toEqual(Array(4).fill([name, null, '', '#BBIFA']));
      expect(readAddress()).toBeUndefined();
    });

    it('writes only the newest layout later', () => {
      writeAddress(MAGE);
      writeAddress(MORE);
      browser = 'obeys';
      calls = [];
      vi.runAllTimers();
      expect(calls).toEqual([['replace', null, '', '#BBIGA']]);
    });

    it('writes nothing later if the edit was undone', () => {
      browser = 'obeys';
      writeAddress(MAGE);
      browser = refusal;
      writeAddress(MORE);
      writeAddress(MAGE);
      expect(vi.getTimerCount()).toBe(0);
      expect(location.hash).toBe('#BBIFA');
    });

    it('leaves a link that was opened meanwhile, read or not', () => {
      writeAddress(MAGE);
      go('#BBIGA');
      browser = 'obeys';
      calls = [];
      vi.runAllTimers();
      expect(calls).toEqual([]);

      browser = refusal;
      readAddress();
      writeAddress(MAGE);
      go('#BBAFB');
      readAddress();
      expect(vi.getTimerCount()).toBe(0);
    });

    it.each([
      ['both calls', ['push', 'replace']],
      ['only pushState', ['push']],
    ])('refusing %s, a push stays one when a later edit takes over', (_, names) => {
      refused = names;
      writeAddress(MAGE, true);
      writeAddress(MORE);
      vi.advanceTimersByTime(1000);
      expect(location.hash).toBe('');
      browser = 'obeys';
      calls = [];
      vi.runAllTimers();
      writeAddress(MOST);
      expect(calls).toEqual([
        ['push', null, '', '#BBIGA'],
        ['replace', null, '', '#BBIHA'],
      ]);
    });

    it('forgets a push that was undone', () => {
      browser = 'obeys';
      writeAddress(MAGE);
      browser = refusal;
      writeAddress(MORE, true);
      calls = [];
      writeAddress(MAGE);
      expect(calls).toEqual([]);
      browser = 'obeys';
      writeAddress(MOST);
      expect(calls).toEqual([['replace', null, '', '#BBIHA']]);
    });

    it('forgets a push when a link is opened', () => {
      writeAddress(MAGE, true);
      go('#BBIGA');
      readAddress();
      browser = 'obeys';
      calls = [];
      writeAddress(MOST);
      expect(calls).toEqual([['replace', null, '', '#BBIHA']]);
    });

    it('keeps trying after an event without a new address', () => {
      writeAddress(MAGE);
      expect(readAddress()).toBeUndefined();
      browser = 'obeys';
      vi.runAllTimers();
      expect(location.hash).toBe('#BBIFA');
    });
  });
});
