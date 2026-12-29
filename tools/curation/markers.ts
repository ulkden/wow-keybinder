import type { Curation } from '../catalog.ts';

export const markers: Curation = {
  menu: [
    { id: 'markers', name: 'Target Markers', groups: [{ id: 'markers', name: 'Target Markers' }] },
  ],
  blocks: [
    {
      group: 'markers/markers',
      // In the window's order. Links hold the numbers (docs/link-format.md). Players also call these
      // "raid markers", so the search finds them by that.
      entries: [
        { kind: 'marker', name: 'Skull', ids: [8], icon: 137008, tags: ['raid'] },
        { kind: 'marker', name: 'Cross', ids: [7], icon: 137007, tags: ['raid'] },
        { kind: 'marker', name: 'Square', ids: [6], icon: 137006, tags: ['raid'] },
        { kind: 'marker', name: 'Moon', ids: [5], icon: 137005, tags: ['raid'] },
        { kind: 'marker', name: 'Triangle', ids: [4], icon: 137004, tags: ['raid'] },
        { kind: 'marker', name: 'Diamond', ids: [3], icon: 137003, tags: ['raid'] },
        { kind: 'marker', name: 'Circle', ids: [2], icon: 137002, tags: ['raid'] },
        { kind: 'marker', name: 'Star', ids: [1], icon: 137001, tags: ['raid'] },
        // The minus sign of the spell Negative Charge. The game's own button is UI art (N7).
        {
          kind: 'marker',
          name: 'Clear Target Marker Icon',
          ids: [0],
          icon: 135768,
          tags: ['raid'],
        },
      ],
    },
  ],
};
