import type { SectionData } from '../core/catalog.ts';
import { namesOf, type Names } from '../core/describe.ts';

export interface GameData {
  readonly names: Names;
  /** By section id */
  readonly sections: ReadonlyMap<string, SectionData>;
}

// Without `eager`, so that these files aren't part of the first script. The menu already is.
const FILES = import.meta.glob<SectionData>(['../data/*.json', '!../data/menu.json'], {
  import: 'default',
});

/** All or nothing: a name missing from half of the data would look like an unknown assignment. */
export async function loadData(): Promise<GameData> {
  const files = await Promise.all(
    Object.entries(FILES).map(
      async ([path, load]) => [path.replace(/^.*\/|\.json$/g, ''), await load()] as const,
    ),
  );
  return { names: namesOf(files.map(([, data]) => data)), sections: new Map(files) };
}
