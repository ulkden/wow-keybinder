import type { Curation } from '../catalog.ts';

export const racials: Curation = {
  menu: [{ id: 'racials', name: 'Racials', groups: [{ id: 'tauren', name: 'Tauren' }] }],
  blocks: [
    { group: 'racials/tauren', entries: [{ kind: 'spell', name: 'War Stomp', ids: [20549] }] },
  ],
};
