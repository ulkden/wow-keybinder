import { CLASS_IDS } from '../../src/core/link-numbers.ts';
import type { Curation } from '../catalog.ts';

export const rogue: Curation = {
  menu: [
    {
      id: 'rogue',
      name: 'Rogue',
      class: CLASS_IDS.rogue,
      icon: 626005,
      groups: [
        { id: 'assassination', name: 'Assassination' },
        { id: 'combat', name: 'Combat' },
        { id: 'subtlety', name: 'Subtlety' },
        { id: 'general', name: 'General' },
      ],
    },
  ],
  blocks: [
    {
      group: 'rogue/assassination',
      entries: [
        { kind: 'spell', name: 'Ambush', ids: [8676, 8724, 8725, 11267, 11268, 11269] },
        { kind: 'spell', name: 'Cheap Shot', ids: [1833] },
        { kind: 'spell', name: 'Cold Blood', ids: [14177] },
        {
          kind: 'spell',
          name: 'Eviscerate',
          ids: [2098, 6760, 6761, 6762, 8623, 8624, 11299, 11300, 31016],
        },
        { kind: 'spell', name: 'Expose Armor', ids: [8647, 8649, 8650, 11197, 11198] },
        { kind: 'spell', name: 'Garrote', ids: [703, 8631, 8632, 8633, 11289, 11290] },
        { kind: 'spell', name: 'Kidney Shot', ids: [408, 8643] },
        { kind: 'spell', name: 'Mutilate', ids: [399956, 1241582, 1241584] },
        { kind: 'spell', name: 'Rupture', ids: [1943, 8639, 8640, 11273, 11274, 11275] },
        { kind: 'spell', name: 'Slice and Dice', ids: [5171, 6774] },
      ],
    },
    {
      group: 'rogue/combat',
      entries: [
        { kind: 'spell', name: 'Adrenaline Rush', ids: [13750] },
        {
          kind: 'spell',
          name: 'Backstab',
          ids: [53, 2589, 2590, 2591, 8721, 11279, 11280, 11281, 25300],
        },
        { kind: 'spell', name: 'Blade Flurry', ids: [13877] },
        { kind: 'spell', name: 'Evasion', ids: [5277] },
        { kind: 'spell', name: 'Feint', ids: [1966, 6768, 8637, 11303, 25302] },
        { kind: 'spell', name: 'Gouge', ids: [1776, 1777, 8629, 11285, 11286] },
        { kind: 'spell', name: 'Kick', ids: [1766, 1767, 1768, 1769] },
        { kind: 'spell', name: 'Riposte', ids: [14251] },
        { kind: 'spell', name: 'Shank', ids: [1329283, 1329549] },
        {
          kind: 'spell',
          name: 'Sinister Strike',
          ids: [1752, 1757, 1758, 1759, 1760, 8621, 11293, 11294],
        },
        { kind: 'spell', name: 'Sprint', ids: [2983, 8696, 11305] },
      ],
    },
    {
      group: 'rogue/subtlety',
      entries: [
        { kind: 'spell', name: 'Blind', ids: [2094] },
        { kind: 'spell', name: 'Death Mark', ids: [1316709, 1325756, 1325757, 1325758] },
        { kind: 'spell', name: 'Disarm Trap', ids: [1842] },
        { kind: 'spell', name: 'Distract', ids: [1725] },
        { kind: 'spell', name: 'Ghostly Strike', ids: [14278] },
        { kind: 'spell', name: 'Hemorrhage', ids: [16511] },
        { kind: 'spell', name: 'Pick Pocket', ids: [921] },
        { kind: 'spell', name: 'Premeditation', ids: [14183] },
        { kind: 'spell', name: 'Preparation', ids: [14185] },
        { kind: 'spell', name: 'Redirect', ids: [438040] },
        { kind: 'spell', name: 'Sap', ids: [6770, 2070, 11297] },
        { kind: 'spell', name: 'Stealth', ids: [1784, 1785, 1786, 1787] },
        { kind: 'spell', name: 'Vanish', ids: [1856, 1857] },
      ],
    },
    {
      group: 'rogue/general',
      entries: [
        { kind: 'spell', name: 'Pick Lock', ids: [1804] },
        { kind: 'spell', name: 'Poisons', ids: [2842] },
        { kind: 'spell', name: 'Shoot Bow', ids: [2480] },
        { kind: 'spell', name: 'Shoot Crossbow', ids: [7919] },
        { kind: 'spell', name: 'Shoot Gun', ids: [7918] },
        { kind: 'spell', name: 'Throw', ids: [2764] },
      ],
    },
    // The poisons themselves are items. The spells that make them are left out.
    // Leftovers of other versions of the game are out: "T-06e1" in docs/plans/owner-decisions.md.
    {
      group: 'rogue/general',
      entries: [
        { kind: 'item', name: 'Crippling Poison', ids: [3775] },
        { kind: 'item', name: 'Crippling Poison II', ids: [3776] },
        { kind: 'item', name: 'Deadly Poison', ids: [2892] },
        { kind: 'item', name: 'Deadly Poison II', ids: [2893] },
        { kind: 'item', name: 'Deadly Poison III', ids: [8984] },
        { kind: 'item', name: 'Deadly Poison IV', ids: [8985] },
        { kind: 'item', name: 'Deadly Poison V', ids: [20844] },
        { kind: 'item', name: 'Instant Poison', ids: [6947] },
        { kind: 'item', name: 'Instant Poison II', ids: [6949] },
        { kind: 'item', name: 'Instant Poison III', ids: [6950] },
        { kind: 'item', name: 'Instant Poison IV', ids: [8926] },
        { kind: 'item', name: 'Instant Poison V', ids: [8927] },
        { kind: 'item', name: 'Instant Poison VI', ids: [8928] },
        { kind: 'item', name: 'Mind-numbing Poison', ids: [5237] },
        { kind: 'item', name: 'Mind-numbing Poison II', ids: [6951] },
        { kind: 'item', name: 'Mind-numbing Poison III', ids: [9186] },
        { kind: 'item', name: 'Wound Poison', ids: [10918] },
        { kind: 'item', name: 'Wound Poison II', ids: [10920] },
        { kind: 'item', name: 'Wound Poison III', ids: [10921] },
        { kind: 'item', name: 'Wound Poison IV', ids: [10922] },
      ],
    },
  ],
};
