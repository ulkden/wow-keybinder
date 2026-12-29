import { EMPTY_LAYOUT, type Layout } from '../core/layout.ts';
import { decodeLink, encodeLink, type LinkResult } from '../core/link.ts';

// The layout in the page's address, after the `#` (ADR 0004). The whole fragment is the layout's, so
// nothing on the page may link to an id.

export type Refusal = Extract<LinkResult, { ok: false }>['reason'];

/** The text that was last read or written */
let known: string | undefined;
/** The write that the browser refused, for later */
let retry: ReturnType<typeof setTimeout> | undefined;
/** The refused write was a push. The next one is too, or the layout before it would be lost. */
let pushWaits = false;

const addressText = () => location.hash.slice(1);

/**
 * The full address of a layout. Not `location.href`: it is behind while the browser refuses writes.
 * A query isn't part of our links.
 */
export const linkTo = (layout: Layout): string =>
  `${location.origin}${location.pathname}#${encodeLink(layout)}`;

/** Over 1,900 characters a link may not fit in a Discord message (ADR 0004). */
export const isTooLong = (link: string): boolean => link.length > 1900;

/** `undefined` if the address is still the one that the page knows */
export function readAddress(): LinkResult | undefined {
  const text = addressText();
  if (text === known) return undefined;
  clearTimeout(retry); // or the old layout would replace this one
  pushWaits = false;
  known = text;
  // No text is no layout yet, while `decodeLink` would call it damaged.
  return text === '' ? { ok: true, layout: EMPTY_LAYOUT } : decodeLink(text);
}

/** After each edit. `push` keeps the layout before it one Back away. */
export function writeAddress(layout: Layout, push = false): void {
  clearTimeout(retry);
  const text = encodeLink(layout);
  // Another address than the known one is a link that was just opened. Its `hashchange` is on its way.
  if (addressText() !== known) return;
  if (text === known) {
    pushWaits = false;
    return;
  }
  pushWaits ||= push;
  try {
    if (pushWaits) history.pushState(null, '', `#${text}`);
    else history.replaceState(null, '', `#${text}`);
  } catch {
    // Browsers limit how often a page may do this. WebKit throws, the others do nothing.
  }
  if (addressText() === text) {
    known = text;
    pushWaits = false;
  } else retry = setTimeout(() => writeAddress(layout), 1000);
}
