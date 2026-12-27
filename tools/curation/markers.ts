import type { Curation } from '../catalog.ts';

export const markers: Curation = {
  menu: [
    { id: 'markers', name: 'Raid Markers', groups: [{ id: 'markers', name: 'Raid Markers' }] },
  ],
  blocks: [
    {
      group: 'markers/markers',
      // Links hold these numbers (docs/link-format.md).
      entries: [
        { kind: 'marker', name: 'Star', ids: [1], icon: 137001 },
        { kind: 'marker', name: 'Circle', ids: [2], icon: 137002 },
        { kind: 'marker', name: 'Diamond', ids: [3], icon: 137003 },
        { kind: 'marker', name: 'Triangle', ids: [4], icon: 137004 },
        { kind: 'marker', name: 'Moon', ids: [5], icon: 137005 },
        { kind: 'marker', name: 'Square', ids: [6], icon: 137006 },
        { kind: 'marker', name: 'Cross', ids: [7], icon: 137007 },
        { kind: 'marker', name: 'Skull', ids: [8], icon: 137008 },
        // The minus sign of the spell Negative Charge. The game's own button is UI art (N7).
        { kind: 'marker', name: 'Clear Target Marker Icon', ids: [0], icon: 135768 },
      ],
    },
  ],
};
