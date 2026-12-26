// Fails when the scripts that the built page loads at once are over budget (N8 in CLAUDE.md).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { initialBytes, MAX_INITIAL_JS_BYTES } from './budget.ts';

const dist = join(import.meta.dirname, '..', 'dist');
const read = (path: string) => readFileSync(join(dist, path), 'utf8');
const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

const bytes = initialBytes(read('index.html'), read);
console.log(`initial JavaScript: ${kb(bytes)} gzipped of ${kb(MAX_INITIAL_JS_BYTES)}`);
if (bytes > MAX_INITIAL_JS_BYTES) {
  console.error('over budget: load less at the start, or split it out');
  process.exitCode = 1;
}
