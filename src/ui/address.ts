import { EMPTY_LAYOUT } from '../core/layout.ts';
import { decodeLink, type LinkResult } from '../core/link.ts';

// The layout in the page's address, after the `#` (ADR 0004). The whole fragment is the layout's, so
// nothing on the page may link to an id.

export type Refusal = Extract<LinkResult, { ok: false }>['reason'];

/** The text that was last read */
let known: string | undefined;

/** `undefined` if the address is still the one that the page knows */
export function readAddress(): LinkResult | undefined {
  const text = location.hash.slice(1);
  if (text === known) return undefined;
  known = text;
  // No text is no layout yet, while `decodeLink` would call it damaged.
  return text === '' ? { ok: true, layout: EMPTY_LAYOUT } : decodeLink(text);
}
