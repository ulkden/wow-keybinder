import { CLASS_IDS } from '../../src/core/link-numbers.ts';
import type { Curation } from '../catalog.ts';

export const warlock: Curation = {
  menu: [
    {
      id: 'warlock',
      name: 'Warlock',
      class: CLASS_IDS.warlock,
      icon: 626007,
      groups: [
        { id: 'affliction', name: 'Affliction' },
        { id: 'demonology', name: 'Demonology' },
        { id: 'destruction', name: 'Destruction' },
        { id: 'general', name: 'General' },
      ],
    },
  ],
  blocks: [
    {
      group: 'warlock/affliction',
      entries: [
        { kind: 'spell', name: 'Amplify Curse', ids: [18288] },
        { kind: 'spell', name: 'Bane of Agony', ids: [980, 1014, 6217, 11711, 11712, 11713] },
        { kind: 'spell', name: 'Bane of Doom', ids: [603] },
        { kind: 'spell', name: 'Corruption', ids: [172, 6222, 6223, 7648, 11671, 11672, 25311] },
        { kind: 'spell', name: 'Curse of Exhaustion', ids: [18223] },
        { kind: 'spell', name: 'Curse of Recklessness', ids: [704, 7658, 7659, 11717] },
        { kind: 'spell', name: 'Curse of the Elements', ids: [440892, 1311676, 1311677, 1311680] },
        { kind: 'spell', name: 'Curse of Tongues', ids: [1714, 11719] },
        { kind: 'spell', name: 'Curse of Weakness', ids: [702, 1108, 6205, 7646, 11707, 11708] },
        { kind: 'spell', name: 'Death Coil', ids: [6789, 17925, 17926] },
        { kind: 'spell', name: 'Drain Life', ids: [689, 699, 709, 7651, 11699, 11700] },
        { kind: 'spell', name: 'Drain Mana', ids: [5138, 6226, 11703, 11704] },
        { kind: 'spell', name: 'Drain Soul', ids: [1120, 8288, 8289, 11675] },
        { kind: 'spell', name: 'Fear', ids: [5782, 6213, 6215] },
        { kind: 'spell', name: 'Howl of Terror', ids: [5484, 17928] },
        { kind: 'spell', name: 'Life Tap', ids: [1454, 1455, 1456, 11687, 11688, 11689] },
        { kind: 'spell', name: 'Siphon Life', ids: [18265, 18879, 18880, 18881] },
        { kind: 'spell', name: 'Wrack', ids: [1316697] },
      ],
    },
    {
      group: 'warlock/demonology',
      entries: [
        { kind: 'spell', name: 'Banish', ids: [710, 18647] },
        { kind: 'spell', name: 'Create Firestone', ids: [6366, 17951, 17952, 17953] },
        { kind: 'spell', name: 'Create Healthstone', ids: [6201, 6202, 5699, 11729, 11730] },
        { kind: 'spell', name: 'Create Soulstone', ids: [693, 20752, 20755, 20756, 20757] },
        { kind: 'spell', name: 'Create Spellstone', ids: [2362, 17727, 17728] },
        { kind: 'spell', name: 'Demon Armor', ids: [706, 1086, 11733, 11734, 11735] },
        { kind: 'spell', name: 'Demon Skin', ids: [687, 696] },
        { kind: 'spell', name: 'Demonic Sacrifice', ids: [18788] },
        { kind: 'spell', name: 'Detect Invisibility', ids: [132, 2970, 11743] },
        { kind: 'spell', name: 'Eye of Kilrogg', ids: [126] },
        { kind: 'spell', name: 'Fel Domination', ids: [18708] },
        { kind: 'spell', name: 'Health Funnel', ids: [755, 3698, 3699, 3700, 11693, 11694, 11695] },
        { kind: 'spell', name: 'Inferno', ids: [1122] },
        { kind: 'spell', name: 'Portal of Summoning', ids: [437169] },
        { kind: 'spell', name: 'Ritual of Doom', ids: [18540] },
        { kind: 'spell', name: 'Ritual of Summoning', ids: [698] },
        { kind: 'spell', name: 'Sense Demons', ids: [5500] },
        { kind: 'spell', name: 'Shadow Ward', ids: [6229, 11739, 11740, 28610] },
        { kind: 'spell', name: 'Soul Link', ids: [19028] },
        { kind: 'spell', name: 'Subjugate Demon', ids: [1098, 11725, 11726] },
        { kind: 'spell', name: 'Summon Felhunter', ids: [691] },
        { kind: 'spell', name: 'Summon Imp', ids: [688] },
        { kind: 'spell', name: 'Summon Incubus', ids: [713] },
        { kind: 'spell', name: 'Summon Succubus', ids: [712] },
        { kind: 'spell', name: 'Summon Voidwalker', ids: [697] },
        { kind: 'spell', name: 'Unending Breath', ids: [5697] },
      ],
    },
    {
      group: 'warlock/destruction',
      entries: [
        { kind: 'spell', name: 'Bane of Havoc', ids: [1225228] },
        { kind: 'spell', name: 'Conflagrate', ids: [1293817, 1293818, 17962, 18930, 18931, 18932] },
        { kind: 'spell', name: 'Hellfire', ids: [1949, 11683, 11684] },
        {
          kind: 'spell',
          name: 'Immolate',
          ids: [348, 707, 1094, 2941, 11665, 11667, 11668, 25309],
        },
        { kind: 'spell', name: 'Incinerate', ids: [412758, 1293812, 1293813] },
        { kind: 'spell', name: 'Rain of Fire', ids: [5740, 6219, 11677, 11678] },
        { kind: 'spell', name: 'Searing Pain', ids: [5676, 17919, 17920, 17921, 17922, 17923] },
        {
          kind: 'spell',
          name: 'Shadow Bolt',
          ids: [686, 695, 705, 1088, 1106, 7641, 11659, 11660, 11661, 25307],
        },
        { kind: 'spell', name: 'Shadowburn', ids: [17877, 18867, 18868, 18869, 18870, 18871] },
        { kind: 'spell', name: 'Soul Fire', ids: [6353, 17924] },
      ],
    },
    {
      group: 'warlock/general',
      entries: [
        { kind: 'spell', name: 'Explorer Imp', ids: [445459] },
        { kind: 'spell', name: 'Shoot', ids: [5019] },
      ],
    },
    // The class mounts. Their rows are in Mounts (777) and name no class.
    {
      group: 'warlock/general',
      lines: [777],
      entries: [
        { kind: 'spell', name: 'Summon Dreadsteed', ids: [23161] },
        { kind: 'spell', name: 'Summon Felsteed', ids: [5784] },
      ],
    },
  ],
};
