import { CLASS_IDS } from '../../src/core/link-numbers.ts';
import type { Curation } from '../catalog.ts';

export const druid: Curation = {
  menu: [
    {
      id: 'druid',
      name: 'Druid',
      class: CLASS_IDS.druid,
      icon: 625999,
      groups: [
        { id: 'balance', name: 'Balance' },
        { id: 'feral-combat', name: 'Feral Combat' },
        { id: 'restoration', name: 'Restoration' },
      ],
    },
  ],
  blocks: [
    {
      group: 'druid/balance',
      entries: [
        { kind: 'spell', name: 'Barkskin', ids: [22812] },
        { kind: 'spell', name: 'Entangling Roots', ids: [339, 1062, 5195, 5196, 9852, 9853] },
        { kind: 'spell', name: 'Faerie Fire', ids: [770, 778, 9749, 9907] },
        { kind: 'spell', name: 'Hibernate', ids: [2637, 18657, 18658] },
        { kind: 'spell', name: 'Hurricane', ids: [16914, 17401, 17402] },
        {
          kind: 'spell',
          name: 'Moonfire',
          ids: [8921, 8924, 8925, 8926, 8927, 8928, 8929, 9833, 9834, 9835],
        },
        { kind: 'spell', name: 'Moonkin Form', ids: [24858] },
        { kind: 'spell', name: "Nature's Grasp", ids: [16689, 16810, 16811, 16812, 16813, 17329] },
        { kind: 'spell', name: 'Soothe Animal', ids: [2908, 8955, 9901] },
        { kind: 'spell', name: 'Starfire', ids: [2912, 8949, 8950, 8951, 9875, 9876, 25298] },
        { kind: 'spell', name: 'Teleport: Moonglade', ids: [18960] },
        { kind: 'spell', name: 'Thorns', ids: [467, 782, 1075, 8914, 9756, 9910] },
        { kind: 'spell', name: 'Wrath', ids: [5176, 5177, 5178, 5179, 5180, 6780, 8905, 9912] },
      ],
    },
    {
      group: 'druid/feral-combat',
      entries: [
        { kind: 'spell', name: 'Aquatic Form', ids: [1066] },
        { kind: 'spell', name: 'Bash', ids: [5211, 6798, 8983] },
        { kind: 'spell', name: 'Bear Form', ids: [5487] },
        { kind: 'spell', name: 'Cat Form', ids: [768] },
        { kind: 'spell', name: 'Challenging Roar', ids: [5209] },
        { kind: 'spell', name: 'Claw', ids: [1082, 3029, 5201, 9849, 9850] },
        { kind: 'spell', name: 'Cower', ids: [8998, 9000, 9892] },
        { kind: 'spell', name: 'Dash', ids: [1850, 9821] },
        { kind: 'spell', name: 'Demoralizing Roar', ids: [99, 1735, 9490, 9747, 9898] },
        { kind: 'spell', name: 'Dire Bear Form', ids: [9634] },
        { kind: 'spell', name: 'Enrage', ids: [5229] },
        // The id that the class learns. Nobody learns the talent's own, 16979.
        { kind: 'spell', name: 'Feral Charge', ids: [1238122] },
        {
          kind: 'spell',
          name: 'Ferocious Bite',
          ids: [1328618, 22568, 22827, 22828, 22829, 31018],
        },
        {
          kind: 'spell',
          name: 'Frenzied Regeneration',
          ids: [22842],
          // What it sets off, without a description.
          leftOut: [22845],
        },
        { kind: 'spell', name: 'Growl', ids: [6795] },
        { kind: 'spell', name: 'Lacerate', ids: [1328617, 1328616, 414644, 1235826, 1235827] },
        { kind: 'spell', name: 'Maul', ids: [6807, 6808, 6809, 8972, 9745, 9880, 9881] },
        { kind: 'spell', name: 'Pounce', ids: [9005, 9823, 9827] },
        { kind: 'spell', name: 'Primal Bite', ids: [407995, 1238069, 1238070] },
        { kind: 'spell', name: 'Prowl', ids: [5215, 6783, 9913] },
        { kind: 'spell', name: 'Rake', ids: [1822, 1823, 1824, 9904] },
        { kind: 'spell', name: 'Ravage', ids: [6785, 6787, 9866, 9867] },
        { kind: 'spell', name: 'Rip', ids: [1079, 9492, 9493, 9752, 9894, 9896] },
        { kind: 'spell', name: 'Shred', ids: [5221, 6800, 8992, 9829, 9830] },
        { kind: 'spell', name: 'Swipe', ids: [779, 780, 769, 9754, 9908] },
        { kind: 'spell', name: 'Track Humanoids', ids: [5225] },
        { kind: 'spell', name: 'Travel Form', ids: [783] },
      ],
    },
    {
      group: 'druid/restoration',
      entries: [
        { kind: 'spell', name: 'Abolish Poison', ids: [2893] },
        { kind: 'spell', name: 'Cure Poison', ids: [8946] },
        { kind: 'spell', name: 'Gift of the Wild', ids: [21849, 21850] },
        {
          kind: 'spell',
          name: 'Healing Touch',
          ids: [5185, 5186, 5187, 5188, 5189, 6778, 8903, 9758, 9888, 9889, 25297],
        },
        { kind: 'spell', name: 'Innervate', ids: [29166] },
        // A Restoration talent, though its skill line is Balance.
        { kind: 'spell', name: 'Insect Swarm', ids: [5570, 24974, 24975, 24976, 24977] },
        {
          kind: 'spell',
          name: 'Mark of the Wild',
          ids: [1126, 5232, 6756, 5234, 8907, 9884, 9885],
        },
        { kind: 'spell', name: "Nature's Swiftness", ids: [17116] },
        { kind: 'spell', name: 'Rebirth', ids: [20484, 20739, 20742, 20747, 20748] },
        {
          kind: 'spell',
          name: 'Regrowth',
          ids: [8936, 8938, 8939, 8940, 8941, 9750, 9856, 9857, 9858],
        },
        {
          kind: 'spell',
          name: 'Rejuvenation',
          ids: [774, 1058, 1430, 2090, 2091, 3627, 8910, 9839, 9840, 9841, 25299],
        },
        { kind: 'spell', name: 'Remove Curse', ids: [2782] },
        { kind: 'spell', name: 'Revive', ids: [437138, 1237948, 1237949, 1237950, 1237951] },
        { kind: 'spell', name: 'Swiftmend', ids: [18562] },
        { kind: 'spell', name: 'Tranquility', ids: [740, 8918, 9862, 9863] },
        { kind: 'spell', name: 'Wild Growth', ids: [408120, 1238214, 1238215] },
      ],
    },
  ],
};
