import type { Curation } from '../catalog.ts';

export const consumables: Curation = {
  menu: [{ id: 'consumables', name: 'Consumables', groups: [{ id: 'world', name: 'World' }] }],
  blocks: [
    {
      group: 'consumables/world',
      entries: [
        { kind: 'item', name: 'Demonic Rune', ids: [12662], tags: ['mana'] },
        { kind: 'item', name: 'Dark Rune', ids: [20520], tags: ['mana'] },
        { kind: 'item', name: 'Whipper Root Tuber', ids: [11951], tags: ['health'] },
      ],
    },
  ],
};
