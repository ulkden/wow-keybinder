import { CLASS_IDS } from '../../src/core/link-numbers.ts';
import type { Curation } from '../catalog.ts';

export const shaman: Curation = {
  menu: [
    {
      id: 'shaman',
      name: 'Shaman',
      class: CLASS_IDS.shaman,
      icon: 626006,
      groups: [
        { id: 'elemental', name: 'Elemental' },
        { id: 'enhancement', name: 'Enhancement' },
        { id: 'restoration', name: 'Restoration' },
      ],
    },
  ],
  blocks: [
    {
      group: 'shaman/elemental',
      entries: [
        { kind: 'spell', name: 'Call of the Ancestors', ids: [66843] },
        { kind: 'spell', name: 'Call of the Elements', ids: [66842] },
        { kind: 'spell', name: 'Call of the Spirits', ids: [66844] },
        { kind: 'spell', name: 'Chain Lightning', ids: [421, 930, 2860, 10605] },
        { kind: 'spell', name: 'Earth Shock', ids: [8042, 8044, 8045, 8046, 10412, 10413, 10414] },
        { kind: 'spell', name: 'Earthbind Totem', ids: [2484] },
        { kind: 'spell', name: 'Fire Nova', ids: [408341, 408342, 408343, 408344, 408345] },
        { kind: 'spell', name: 'Flame Shock', ids: [8050, 8052, 8053, 10447, 10448, 29228] },
        { kind: 'spell', name: 'Frost Shock', ids: [8056, 8058, 10472, 10473] },
        {
          kind: 'spell',
          name: 'Lightning Bolt',
          ids: [403, 529, 548, 915, 943, 6041, 10391, 10392, 15207, 15208],
        },
        {
          kind: 'spell',
          name: 'Lightning Mastery',
          ids: [16166],
          // Ranks 2 to 5 of a passive talent with the same name.
          leftOut: [16579, 16580, 16581, 16582],
        },
        { kind: 'spell', name: 'Magma Totem', ids: [8190, 10585, 10586, 10587] },
        { kind: 'spell', name: 'Purge', ids: [370, 8012] },
        { kind: 'spell', name: 'Searing Totem', ids: [3599, 6363, 6364, 6365, 10437, 10438] },
        { kind: 'spell', name: 'Stoneclaw Totem', ids: [5730, 6390, 6391, 6392, 10427, 10428] },
        { kind: 'spell', name: 'Totemic Recall', ids: [36936] },
      ],
    },
    {
      group: 'shaman/enhancement',
      entries: [
        { kind: 'spell', name: 'Astral Recall', ids: [556] },
        { kind: 'spell', name: 'Far Sight', ids: [6196] },
        { kind: 'spell', name: 'Fire Resistance Totem', ids: [8184, 10537, 10538] },
        { kind: 'spell', name: 'Flametongue Totem', ids: [8227, 8249, 10526, 16387] },
        { kind: 'spell', name: 'Flametongue Weapon', ids: [8024, 8027, 8030, 16339, 16341, 16342] },
        { kind: 'spell', name: 'Frost Resistance Totem', ids: [8181, 10478, 10479] },
        { kind: 'spell', name: 'Frostbrand Weapon', ids: [8033, 8038, 10456, 16355, 16356] },
        { kind: 'spell', name: 'Ghost Wolf', ids: [2645] },
        { kind: 'spell', name: 'Grace of Air Totem', ids: [8835, 10627, 25359] },
        { kind: 'spell', name: 'Grounding Totem', ids: [8177] },
        {
          kind: 'spell',
          name: 'Lightning Shield',
          ids: [324, 325, 905, 945, 8134, 10431, 10432],
          // The bolts that hit the attacker, one for each rank.
          leftOut: [26363, 26364, 26365, 26366, 26367, 26369, 26370],
        },
        { kind: 'spell', name: 'Nature Resistance Totem', ids: [10595, 10600, 10601] },
        { kind: 'spell', name: 'Rage of the Farseer', ids: [425336] },
        {
          kind: 'spell',
          name: 'Rockbiter Weapon',
          ids: [8017, 8018, 8019, 10399, 16314, 16315, 16316],
        },
        { kind: 'spell', name: 'Sentry Totem', ids: [6495] },
        { kind: 'spell', name: 'Stoneskin Totem', ids: [8071, 8154, 8155, 10406, 10407, 10408] },
        { kind: 'spell', name: 'Stormstrike', ids: [17364] },
        { kind: 'spell', name: 'Strength of Earth Totem', ids: [8075, 8160, 8161, 10442, 25361] },
        { kind: 'spell', name: 'Totemic Call', ids: [437009] },
        { kind: 'spell', name: 'Water Breathing', ids: [131] },
        { kind: 'spell', name: 'Water Walking', ids: [546] },
        { kind: 'spell', name: 'Windfury Totem', ids: [8512, 10613, 10614] },
        { kind: 'spell', name: 'Windfury Weapon', ids: [8232, 8235, 10486, 16362] },
        { kind: 'spell', name: 'Windwall Totem', ids: [15107, 15111, 15112] },
      ],
    },
    {
      group: 'shaman/restoration',
      entries: [
        { kind: 'spell', name: 'Ancestral Spirit', ids: [2008, 20609, 20610, 20776, 20777] },
        { kind: 'spell', name: 'Chain Heal', ids: [1064, 10622, 10623] },
        { kind: 'spell', name: 'Cure Disease', ids: [2870] },
        { kind: 'spell', name: 'Cure Poison', ids: [526] },
        { kind: 'spell', name: 'Disease Cleansing Totem', ids: [8170] },
        { kind: 'spell', name: 'Healing Stream Totem', ids: [5394, 6375, 6377, 10462, 10463] },
        {
          kind: 'spell',
          name: 'Healing Wave',
          ids: [331, 332, 547, 913, 939, 959, 8005, 10395, 10396, 25357],
        },
        {
          kind: 'spell',
          name: 'Lesser Healing Wave',
          ids: [8004, 8008, 8010, 10466, 10467, 10468],
        },
        { kind: 'spell', name: 'Mana Spring Totem', ids: [5675, 10495, 10496, 10497] },
        { kind: 'spell', name: 'Mana Tide Totem', ids: [16190, 17354, 17359, 1325256] },
        { kind: 'spell', name: "Nature's Swiftness", ids: [16188] },
        { kind: 'spell', name: 'Poison Cleansing Totem', ids: [8166] },
        { kind: 'spell', name: 'Riptide', ids: [408521, 1239242, 1239243] },
        { kind: 'spell', name: 'Tremor Totem', ids: [8143] },
      ],
    },
  ],
};
