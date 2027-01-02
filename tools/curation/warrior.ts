import { CLASS_IDS } from '../../src/core/link-numbers.ts';
import type { Curation } from '../catalog.ts';

export const warrior: Curation = {
  menu: [
    {
      id: 'warrior',
      name: 'Warrior',
      class: CLASS_IDS.warrior,
      icon: 626008,
      groups: [
        { id: 'arms', name: 'Arms' },
        { id: 'fury', name: 'Fury' },
        { id: 'protection', name: 'Protection' },
        { id: 'general', name: 'General' },
      ],
    },
  ],
  blocks: [
    {
      group: 'warrior/arms',
      entries: [
        { kind: 'spell', name: 'Battle Stance', ids: [2457] },
        { kind: 'spell', name: 'Charge', ids: [100, 6178, 11578] },
        { kind: 'spell', name: 'Hamstring', ids: [1715, 7372, 7373] },
        {
          kind: 'spell',
          name: 'Heroic Strike',
          ids: [78, 284, 285, 1608, 11564, 11565, 11566, 11567, 25286],
        },
        { kind: 'spell', name: 'Mocking Blow', ids: [694, 7400, 7402, 20559, 20560] },
        { kind: 'spell', name: 'Mortal Strike', ids: [12294, 21551, 21552, 21553] },
        { kind: 'spell', name: 'Overpower', ids: [7384, 7887, 11584, 11585] },
        { kind: 'spell', name: 'Rend', ids: [772, 6546, 6547, 6548, 11572, 11573, 11574] },
        { kind: 'spell', name: 'Retaliation', ids: [20230] },
        { kind: 'spell', name: 'Spearing Strike', ids: [1310222] },
        { kind: 'spell', name: 'Sweeping Strikes', ids: [12292] },
        { kind: 'spell', name: 'Thunder Clap', ids: [6343, 8198, 8204, 8205, 11580, 11581] },
        { kind: 'spell', name: 'Victory Rush', ids: [402927] },
      ],
    },
    {
      group: 'warrior/fury',
      entries: [
        {
          kind: 'spell',
          name: 'Battle Shout',
          ids: [6673, 5242, 6192, 11549, 11550, 11551, 25289],
        },
        { kind: 'spell', name: 'Berserker Rage', ids: [18499] },
        { kind: 'spell', name: 'Berserker Stance', ids: [2458] },
        { kind: 'spell', name: 'Bloodthirst', ids: [23881, 23892, 23893, 23894] },
        { kind: 'spell', name: 'Challenging Shout', ids: [1161] },
        { kind: 'spell', name: 'Cleave', ids: [845, 7369, 11608, 11609, 20569] },
        { kind: 'spell', name: 'Death Wish', ids: [12328] },
        { kind: 'spell', name: 'Demoralizing Shout', ids: [1160, 6190, 11554, 11555, 11556] },
        { kind: 'spell', name: 'Execute', ids: [5308, 20658, 20660, 20661, 20662] },
        { kind: 'spell', name: 'Intercept', ids: [20252, 20616, 20617] },
        { kind: 'spell', name: 'Intimidating Shout', ids: [5246] },
        { kind: 'spell', name: 'Piercing Howl', ids: [12323] },
        { kind: 'spell', name: 'Pummel', ids: [6552, 6554] },
        { kind: 'spell', name: 'Reckless Swings', ids: [1329555] },
        { kind: 'spell', name: 'Recklessness', ids: [1719] },
        { kind: 'spell', name: 'Slam', ids: [1240193, 1464, 8820, 11604, 11605] },
        { kind: 'spell', name: 'Whirlwind', ids: [1680] },
      ],
    },
    {
      group: 'warrior/protection',
      entries: [
        { kind: 'spell', name: 'Bloodrage', ids: [2687] },
        { kind: 'spell', name: 'Concussion Blow', ids: [12809] },
        { kind: 'spell', name: 'Defensive Stance', ids: [71] },
        { kind: 'spell', name: 'Disarm', ids: [676] },
        { kind: 'spell', name: 'Last Stand', ids: [12975] },
        { kind: 'spell', name: 'Revenge', ids: [6572, 6574, 7379, 11600, 11601, 25288] },
        { kind: 'spell', name: 'Shield Bash', ids: [72, 1671, 1672] },
        { kind: 'spell', name: 'Shield Block', ids: [2565] },
        { kind: 'spell', name: 'Shield Slam', ids: [23922, 23923, 23924, 23925] },
        { kind: 'spell', name: 'Shield Wall', ids: [871] },
        { kind: 'spell', name: 'Sunder Armor', ids: [7386, 7405, 8380, 11596, 11597] },
        { kind: 'spell', name: 'Taunt', ids: [355] },
      ],
    },
    {
      group: 'warrior/general',
      entries: [
        { kind: 'spell', name: 'Shoot Bow', ids: [2480] },
        { kind: 'spell', name: 'Shoot Crossbow', ids: [7919] },
        { kind: 'spell', name: 'Shoot Gun', ids: [7918] },
        { kind: 'spell', name: 'Throw', ids: [2764] },
      ],
    },
  ],
};
