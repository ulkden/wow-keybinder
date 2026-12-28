import type { Curation } from '../catalog.ts';

export const macro: Curation = {
  menu: [{ id: 'macro', name: 'Macro/Generic', groups: [{ id: 'macro', name: 'Macro/Generic' }] }],
  blocks: [
    {
      group: 'macro/macro',
      // The page asks for the name (`UNNAMED` in src/core/catalog.ts). The icon is the question mark.
      entries: [{ kind: 'macro', name: 'Macro', ids: [0], icon: 134400, tags: ['custom'] }],
    },
  ],
};
