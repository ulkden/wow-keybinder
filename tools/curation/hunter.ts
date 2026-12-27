import { CLASS_IDS } from '../../src/core/link-numbers.ts';
import type { Curation } from '../catalog.ts';

export const hunter: Curation = {
  menu: [
    {
      id: 'hunter',
      name: 'Hunter',
      class: CLASS_IDS.hunter,
      icon: 626000,
      groups: [
        { id: 'beast-mastery', name: 'Beast Mastery' },
        { id: 'marksmanship', name: 'Marksmanship' },
        { id: 'survival', name: 'Survival' },
        { id: 'general', name: 'General' },
      ],
    },
  ],
  blocks: [
    {
      group: 'hunter/beast-mastery',
      entries: [
        { kind: 'spell', name: 'Aspect of the Beast', ids: [13161, 1299445, 1299446, 1299447] },
        { kind: 'spell', name: 'Aspect of the Cheetah', ids: [5118] },
        { kind: 'spell', name: 'Aspect of the Falcon', ids: [469145] },
        {
          kind: 'spell',
          name: 'Aspect of the Hawk',
          ids: [13165, 14318, 14319, 14320, 14321, 14322, 25296],
        },
        { kind: 'spell', name: 'Aspect of the Monkey', ids: [13163] },
        { kind: 'spell', name: 'Aspect of the Pack', ids: [13159] },
        { kind: 'spell', name: 'Aspect of the Viper', ids: [415423] },
        { kind: 'spell', name: 'Aspect of the Wild', ids: [20043, 20190] },
        { kind: 'spell', name: 'Beast Lore', ids: [1462] },
        { kind: 'spell', name: 'Beast Training', ids: [5149] },
        { kind: 'spell', name: 'Bestial Wrath', ids: [19574] },
        { kind: 'spell', name: 'Call Pet', ids: [883] },
        { kind: 'spell', name: 'Dismiss Pet', ids: [2641] },
        { kind: 'spell', name: 'Eagle Eye', ids: [6197] },
        { kind: 'spell', name: 'Eyes of the Beast', ids: [1002] },
        { kind: 'spell', name: 'Feed Pet', ids: [6991] },
        {
          kind: 'spell',
          name: 'Intimidation',
          ids: [19577],
          // What it does to the target. No description.
          leftOut: [24394],
        },
        { kind: 'spell', name: 'Mend Pet', ids: [136, 3111, 3661, 3662, 13542, 13543, 13544] },
        { kind: 'spell', name: 'Revive Pet', ids: [982] },
        { kind: 'spell', name: 'Scare Beast', ids: [1513, 14326, 14327] },
        { kind: 'spell', name: 'Summon Hawk', ids: [1293241, 1293525, 1293526, 1293527] },
        {
          kind: 'spell',
          name: 'Tame Beast',
          ids: [1515],
          // Parts of the taming. No description.
          leftOut: [13481, 13535],
        },
        { kind: 'spell', name: 'Tranquilizing Shot', ids: [19801] },
      ],
    },
    {
      group: 'hunter/marksmanship',
      entries: [
        { kind: 'spell', name: 'Aimed Shot', ids: [19434, 20900, 20901, 20902, 20903, 20904] },
        {
          kind: 'spell',
          name: 'Arcane Shot',
          ids: [3044, 14281, 14282, 14283, 14284, 14285, 14286, 14287],
        },
        { kind: 'spell', name: 'Auto Shot', ids: [75] },
        { kind: 'spell', name: 'Black Arrow', ids: [3674, 14296] },
        { kind: 'spell', name: 'Concussive Shot', ids: [5116] },
        {
          kind: 'spell',
          name: 'Distracting Shot',
          ids: [20736, 14274, 15629, 15630, 15631, 15632],
        },
        { kind: 'spell', name: 'Enchanted Flare', ids: [1221404] },
        { kind: 'spell', name: 'Flare', ids: [1543] },
        { kind: 'spell', name: "Hunter's Mark", ids: [1130, 14323, 14324, 14325] },
        { kind: 'spell', name: 'Multi-Shot', ids: [2643] },
        { kind: 'spell', name: 'Rapid Fire', ids: [3045] },
        { kind: 'spell', name: 'Scatter Shot', ids: [19503] },
        { kind: 'spell', name: 'Scorpid Sting', ids: [3043] },
        {
          kind: 'spell',
          name: 'Serpent Sting',
          ids: [1978, 13549, 13550, 13551, 13552, 13553, 13554, 13555, 25295],
        },
        { kind: 'spell', name: 'Sniper Shot', ids: [1310687, 1310785, 1310786] },
        { kind: 'spell', name: 'Trueshot Aura', ids: [1299346, 1299348, 19506, 20905, 20906] },
        { kind: 'spell', name: 'Viper Sting', ids: [3034, 14279, 14280] },
        { kind: 'spell', name: 'Volley', ids: [1510, 14294, 14295] },
      ],
    },
    {
      group: 'hunter/survival',
      entries: [
        { kind: 'spell', name: 'Counterattack', ids: [19306, 1242634, 20909, 20910] },
        { kind: 'spell', name: 'Deterrence', ids: [19263] },
        { kind: 'spell', name: 'Disengage', ids: [781, 14272, 14273] },
        {
          kind: 'spell',
          name: 'Explosive Trap',
          ids: [13813, 14316, 14317],
          // The explosion of each rank, which its trap sets off.
          leftOut: [13812, 14314, 14315],
        },
        { kind: 'spell', name: 'Feign Death', ids: [5384] },
        { kind: 'spell', name: 'Freezing Trap', ids: [1499, 14310, 14311] },
        { kind: 'spell', name: 'Frost Trap', ids: [13809] },
        { kind: 'spell', name: 'Heart of the Lion', ids: [409580] },
        {
          kind: 'spell',
          name: 'Immolation Trap',
          ids: [13795, 14302, 14303, 14304, 14305],
          // The burning of each rank, which its trap sets off.
          leftOut: [13797, 14298, 14299, 14300, 14301],
        },
        { kind: 'spell', name: 'Lacerate', ids: [24118, 24119, 24120, 1299332] },
        { kind: 'spell', name: 'Mongoose Bite', ids: [1495, 14269, 14270, 14271] },
        {
          kind: 'spell',
          name: 'Raptor Strike',
          ids: [2973, 14260, 14261, 14262, 14263, 14264, 14265, 14266],
        },
        { kind: 'spell', name: 'Strider Kick', ids: [1317257] },
        { kind: 'spell', name: 'Track Beasts', ids: [1494] },
        { kind: 'spell', name: 'Track Demons', ids: [19878] },
        { kind: 'spell', name: 'Track Dragonkin', ids: [19879] },
        { kind: 'spell', name: 'Track Elementals', ids: [19880] },
        { kind: 'spell', name: 'Track Giants', ids: [19882] },
        { kind: 'spell', name: 'Track Hidden', ids: [19885] },
        { kind: 'spell', name: 'Track Humanoids', ids: [19883] },
        { kind: 'spell', name: 'Track Undead', ids: [19884] },
        { kind: 'spell', name: 'Wing Clip', ids: [2974, 14267, 14268] },
      ],
    },
    { group: 'hunter/general', entries: [{ kind: 'spell', name: 'Throw', ids: [2764] }] },
  ],
};
