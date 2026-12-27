import { CLASS_IDS } from '../../src/core/link-numbers.ts';
import type { Curation } from '../catalog.ts';

export const mage: Curation = {
  menu: [
    {
      id: 'mage',
      name: 'Mage',
      class: CLASS_IDS.mage,
      groups: [{ id: 'frost', name: 'Frost' }],
    },
  ],
  blocks: [
    {
      group: 'mage/frost',
      entries: [
        {
          kind: 'spell',
          name: 'Frostbolt',
          ids: [116, 205, 837, 7322, 8406, 8407, 8408, 10179, 10180, 10181, 25304],
        },
      ],
    },
  ],
};
