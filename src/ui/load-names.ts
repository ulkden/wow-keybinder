import type { SectionData } from '../core/catalog.ts';
import { namesOf, type Names } from '../core/describe.ts';

// Without `eager`, so that these files aren't part of the first script. The menu already is.
const FILES = import.meta.glob<SectionData>(['../data/*.json', '!../data/menu.json'], {
  import: 'default',
});

/** All or nothing: a name missing from half of the data would look like an unknown assignment. */
export async function loadNames(): Promise<Names> {
  return namesOf(await Promise.all(Object.values(FILES).map((load) => load())));
}
