import { posix } from 'node:path';
import { gzipSync } from 'node:zlib';

export const MAX_INITIAL_JS_BYTES = 60 * 1024;

/** Paths, relative to the build folder, of the scripts that index.html loads at once. */
export function initialScripts(html: string): string[] {
  const paths: string[] = [];
  for (const [tag] of html.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    const isScript = /^<script/i.test(tag);
    if (!isScript && !/\brel=["']?modulepreload/i.test(tag)) continue;
    const url = (isScript ? /\ssrc=["']([^"']+)/i : /\shref=["']([^"']+)/i).exec(tag)?.[1];
    if (!url) continue;
    if (/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(url)) {
      throw new Error(`${url} is not a relative path, so it breaks under another address`);
    }
    paths.push(posix.normalize(url));
  }
  if (paths.length === 0) throw new Error('index.html loads no script, so nothing was measured');
  return [...new Set(paths)];
}

/**
 * Static imports are followed, because the browser fetches those before the page starts.
 * Dynamic imports aren't counted, not even one that runs at startup: they load the names of the
 * abilities, and the class page works without those.
 */
export function initialBytes(html: string, read: (path: string) => string): number {
  const queue = initialScripts(html);
  const seen = new Set<string>();
  let total = 0;
  for (let path = queue.pop(); path !== undefined; path = queue.pop()) {
    if (seen.has(path)) continue;
    seen.add(path);
    const code = read(path);
    total += gzipSync(code).length;
    for (const [, specifier] of code.matchAll(
      /\b(?:import|export)\s*(?:[\w$*{}\s,]+?\bfrom\s*)?["'](\.[^"']+)["']/g,
    )) {
      if (specifier) queue.push(posix.join(posix.dirname(path), specifier));
    }
  }
  return total;
}
