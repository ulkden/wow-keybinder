import { CLASS_IDS } from '../../src/core/link-numbers.ts';
import type { Curation } from '../catalog.ts';

export const racials: Curation = {
  menu: [
    {
      id: 'racials',
      name: 'Racials',
      groups: [
        { id: 'human', name: 'Human' },
        { id: 'dwarf', name: 'Dwarf' },
        { id: 'night-elf', name: 'Night Elf' },
        { id: 'gnome', name: 'Gnome' },
        { id: 'high-order-skyborne', name: 'High Order Skyborne' },
        { id: 'orc', name: 'Orc' },
        { id: 'undead', name: 'Undead' },
        { id: 'tauren', name: 'Tauren' },
        { id: 'troll', name: 'Troll' },
        { id: 'windshaper-skyborne', name: 'Windshaper Skyborne' },
      ],
    },
  ],
  blocks: [
    {
      group: 'racials/human',
      entries: [
        { kind: 'spell', name: 'Perception', ids: [20600] },
        { kind: 'spell', name: 'Will to Survive', ids: [1259718] },
      ],
    },
    {
      group: 'racials/dwarf',
      entries: [
        { kind: 'spell', name: 'Find Treasure', ids: [2481] },
        { kind: 'spell', name: 'Stoneform', ids: [20594] },
      ],
    },
    {
      group: 'racials/night-elf',
      entries: [
        { kind: 'spell', name: "Elune's Light", ids: [1259799] },
        { kind: 'spell', name: 'Shadowmeld', ids: [20580] },
      ],
    },
    {
      group: 'racials/gnome',
      entries: [
        { kind: 'spell', name: 'Escape Artist', ids: [20589] },
        // The game has another Eureka! for each class that a Gnome can be.
        { kind: 'spell', name: 'Eureka!', class: CLASS_IDS.warrior, ids: [1259813] },
        { kind: 'spell', name: 'Eureka!', class: CLASS_IDS.rogue, ids: [1259812] },
        { kind: 'spell', name: 'Eureka!', class: CLASS_IDS.priest, ids: [1259823] },
        { kind: 'spell', name: 'Eureka!', class: CLASS_IDS.mage, ids: [1259817] },
        { kind: 'spell', name: 'Eureka!', class: CLASS_IDS.warlock, ids: [1259821] },
      ],
    },
    {
      group: 'racials/high-order-skyborne',
      entries: [{ kind: 'spell', name: 'Read Leyline', ids: [1259705] }],
    },
    {
      group: 'racials/orc',
      entries: [
        { kind: 'spell', name: 'Blood Fury', ids: [20572] },
        { kind: 'spell', name: 'Shatter Curse', ids: [1299026] },
      ],
    },
    {
      group: 'racials/undead',
      entries: [
        { kind: 'spell', name: 'Cannibalize', ids: [20577] },
        { kind: 'spell', name: 'Will of the Forsaken', ids: [7744] },
      ],
    },
    {
      group: 'racials/tauren',
      entries: [
        { kind: 'spell', name: 'Cultivation', ids: [20552] },
        { kind: 'spell', name: 'War Stomp', ids: [20549] },
      ],
    },
    {
      group: 'racials/troll',
      entries: [
        { kind: 'spell', name: 'Berserking', ids: [20554] },
        { kind: 'spell', name: 'Rapid Regeneration', ids: [1260270] },
      ],
    },
    {
      group: 'racials/windshaper-skyborne',
      entries: [{ kind: 'spell', name: 'Skysight', ids: [1259686] }],
    },
    // After all others, so that it comes last in both groups.
    {
      group: 'racials/high-order-skyborne',
      alsoIn: 'racials/windshaper-skyborne',
      entries: [{ kind: 'spell', name: 'Walk on Air', ids: [1259416] }],
    },
  ],
};
