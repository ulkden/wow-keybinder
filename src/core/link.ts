import { LAYERS } from './layers.ts';
import { slotOf, type Bindable, type Layout, type Slot } from './layout.ts';
import { KEY_ORDER, KIND_NUMBERS } from './link-numbers.ts';

// The text after the `#` of a link. docs/link-format.md describes it, and says what can be added
// without breaking a link (N1).

/** In code points. The game's interface has the same limit. */
export const MAX_MACRO_NAME = 16;

export type LinkResult =
  | { readonly ok: true; readonly layout: Layout }
  | { readonly ok: false; readonly reason: 'newer' | 'damaged' };

const VERSION = 1;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** A slot number is layer × 256 + key number. */
const KEYS_PER_LAYER = 256;
const ID_KINDS = ['spell', 'item', 'function', 'marker'] as const;

/** Any text as a name that fits: no half surrogate pairs, and at most 16 code points. */
export function fitMacroName(text: string): string {
  const wellFormed = text.replace(/\p{Surrogate}/gu, '\ufffd');
  return [...wellFormed].slice(0, MAX_MACRO_NAME).join('');
}

// The writers return a string of 0s and 1s.

/**
 * Throws a `RangeError` for a number that has no place in a link. Only a mistake in the data or the
 * code can cause one, and a wrong link would be worse.
 */
function whole(value: number, min: number, max: number): number {
  if (Number.isInteger(value) && value >= min && value <= max) return value;
  throw new RangeError(`Not a whole number from ${min} to ${max}: ${value}`);
}

function writeFixed(value: number, bits: number, min = 0): string {
  return whole(value, min, 2 ** bits - 1)
    .toString(2)
    .padStart(bits, '0');
}

/** num(p): the number of digits in `p` bits, then the digits without the first, which is 1. */
function writeNum(value: number, p: number): string {
  const digits = whole(value, 0, 2 ** (2 ** p - 1) - 1).toString(2);
  return value === 0 ? writeFixed(0, p) : writeFixed(digits.length, p) + digits.slice(1);
}

function writeBytes(bytes: readonly number[]): string {
  return writeNum(bytes.length, 3) + bytes.map((byte) => writeFixed(byte, 8)).join('');
}

function writeBindable(bindable: Bindable): string {
  if (bindable.kind === 'unknown') {
    return writeFixed(whole(bindable.kindNumber, 5, 7), 3) + writeBytes(bindable.bytes);
  }
  const kind = writeFixed(KIND_NUMBERS[bindable.kind], 3);
  if (bindable.kind !== 'macro') return kind + writeNum(bindable.id, 5);
  return kind + writeBytes([...new TextEncoder().encode(fitMacroName(bindable.name))]);
}

/** The same layout always gives the same text. Throws a `RangeError` for what can't be written. */
export function encodeLink(layout: Layout): string {
  const { game, classId, mouseButtons, bindings, onUnknownKeys } = layout;
  const entries: string[] = [];
  let next = 0;
  for (const layer of LAYERS) {
    for (let number = 0; number < KEYS_PER_LAYER; number++) {
      const key = KEY_ORDER[number];
      const slot = layer * KEYS_PER_LAYER + number;
      const bindable = key ? bindings.get(slotOf(layer, key)) : onUnknownKeys.get(slot);
      if (!bindable) continue;
      entries.push(writeNum(slot - next, 4) + writeBindable(bindable));
      next = slot + 1;
    }
  }
  // Nothing is dropped unnoticed.
  if (entries.length !== bindings.size + onUnknownKeys.size) {
    throw new RangeError('An assignment is on a slot that links do not have');
  }
  const bits = [
    writeFixed(VERSION, 6),
    writeFixed(game, 6, 1),
    writeFixed(classId, 6),
    writeFixed(mouseButtons, 6, 1),
    writeNum(entries.length, 4),
    ...entries,
    '00', // the end, which the last character fills up with 0s
  ].join('');
  return bits.replace(/.{1,6}/g, (six) => ALPHABET.charAt(parseInt(six.padEnd(6, '0'), 2)));
}

/** Throws if the text breaks any rule. It reads from the left and stops at the first problem. */
function readLayout(text: string): Layout {
  let position = 0; // of the next bit
  let character = 0;

  function check(condition: boolean): asserts condition {
    if (!condition) throw new Error('Damaged link');
  }
  // `* 2 +`, because bit operators work on signed 32 bits.
  function read(bits: number): number {
    let value = 0;
    for (const end = position + bits; position < end; position++) {
      const bit = position % 6;
      if (bit === 0) {
        const index = position / 6;
        check(index < text.length); // past the end, indexOf('') would give 0, an `A`
        character = ALPHABET.indexOf(text.charAt(index));
        check(character >= 0);
      }
      value = value * 2 + ((character >> (5 - bit)) & 1);
    }
    return value;
  }
  function readNum(p: number): number {
    const digits = read(p);
    return digits === 0 ? 0 : 2 ** (digits - 1) + read(digits - 1);
  }
  function readBindable(): Bindable {
    const kindNumber = read(3);
    const kind = ID_KINDS.find((kind) => KIND_NUMBERS[kind] === kindNumber);
    if (kind) return { kind, id: readNum(5) };
    const bytes = Array.from({ length: readNum(3) }, () => read(8));
    if (kindNumber !== KIND_NUMBERS.macro) return { kind: 'unknown', kindNumber, bytes };
    // Without both options, bad bytes or a U+FEFF at the start would change the name unnoticed.
    const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
    const name = utf8.decode(new Uint8Array(bytes));
    check([...name].length <= MAX_MACRO_NAME);
    return { kind: 'macro', name };
  }

  check(read(6) === VERSION);
  const game = read(6);
  const classId = read(6);
  const mouseButtons = read(6);
  check(game > 0 && mouseButtons > 0);
  const bindings = new Map<Slot, Bindable>();
  const onUnknownKeys = new Map<number, Bindable>();
  let next = 0;
  for (let left = readNum(4); left > 0; left--) {
    const slot = next + readNum(4);
    const layer = LAYERS[Math.floor(slot / KEYS_PER_LAYER)];
    check(layer !== undefined);
    const key = KEY_ORDER[slot % KEYS_PER_LAYER];
    if (key) bindings.set(slotOf(layer, key), readBindable());
    else onUnknownKeys.set(slot, readBindable());
    next = slot + 1;
  }
  check(read(2) === 0);
  check(read((6 - (position % 6)) % 6) === 0);
  check(position / 6 >= text.length); // nothing follows
  return { game, classId, mouseButtons, bindings, onUnknownKeys };
}

/** Takes any text and never throws (N3). */
export function decodeLink(text: string): LinkResult {
  // The first character is the version. What follows a newer one can't be read.
  if (ALPHABET.indexOf(text.charAt(0)) > VERSION) return { ok: false, reason: 'newer' };
  try {
    return { ok: true, layout: readLayout(text) };
  } catch {
    return { ok: false, reason: 'damaged' };
  }
}
