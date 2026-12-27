import { CLASS_IDS } from '../../src/core/link-numbers.ts';
import type { Curation } from '../catalog.ts';

export const priest: Curation = {
  menu: [
    {
      id: 'priest',
      name: 'Priest',
      class: CLASS_IDS.priest,
      icon: 626004,
      groups: [
        { id: 'discipline', name: 'Discipline' },
        { id: 'holy', name: 'Holy' },
        { id: 'shadow', name: 'Shadow' },
        { id: 'general', name: 'General' },
      ],
    },
  ],
  blocks: [
    // A tag names the only race that has the spell.
    {
      group: 'priest/discipline',
      entries: [
        { kind: 'spell', name: 'Confounding Flash', ids: [1277455], tags: ['gnome'] },
        {
          kind: 'spell',
          name: 'Contingency Plan',
          ids: [1277462, 1277634, 1277638, 1277639, 1277640],
          tags: ['gnome'],
        },
        { kind: 'spell', name: 'Dispel Magic', ids: [527, 988] },
        { kind: 'spell', name: 'Divine Spirit', ids: [14752, 14818, 14819, 27841] },
        { kind: 'spell', name: "Elune's Grace", ids: [2651], tags: ['night elf'] },
        {
          kind: 'spell',
          name: 'Feedback',
          ids: [13896, 19271, 19273, 19274, 19275],
          tags: ['human'],
        },
        { kind: 'spell', name: 'Inner Fire', ids: [588, 7128, 602, 1006, 10951, 10952] },
        { kind: 'spell', name: 'Inner Focus', ids: [14751] },
        { kind: 'spell', name: 'Levitate', ids: [1706] },
        { kind: 'spell', name: 'Mana Burn', ids: [8129, 8131, 10874, 10875, 10876] },
        { kind: 'spell', name: 'Penance', ids: [402174, 1240720, 1240721, 1316995] },
        { kind: 'spell', name: 'Power Infusion', ids: [10060] },
        {
          kind: 'spell',
          name: 'Power Word: Fortitude',
          ids: [1243, 1244, 1245, 2791, 10937, 10938],
        },
        {
          kind: 'spell',
          name: 'Power Word: Shield',
          ids: [17, 592, 600, 3747, 6065, 6066, 10898, 10899, 10900, 10901],
        },
        { kind: 'spell', name: 'Prayer of Fortitude', ids: [21562, 21564] },
        { kind: 'spell', name: 'Prayer of Spirit', ids: [27681] },
        { kind: 'spell', name: 'Shackle Undead', ids: [9484, 9485, 10955] },
        {
          kind: 'spell',
          name: 'Starshards',
          ids: [10797, 19296, 19299, 19302, 19303, 19304, 19305],
          tags: ['night elf'],
        },
      ],
    },
    {
      group: 'priest/holy',
      entries: [
        { kind: 'spell', name: 'Abolish Disease', ids: [552] },
        {
          kind: 'spell',
          name: 'Chastise',
          ids: [1277331, 1277332, 1277333, 1277334, 1277335],
          tags: ['dwarf'],
        },
        { kind: 'spell', name: 'Cure Disease', ids: [528] },
        {
          kind: 'spell',
          name: 'Desperate Prayer',
          ids: [13908, 19236, 19238, 19240, 19241, 19242, 19243],
          tags: ['dwarf'],
        },
        {
          kind: 'spell',
          name: 'Divine Grace',
          ids: [1277370, 1277371, 1277372, 1277374, 1277376, 1277377, 1277378],
          tags: ['human'],
        },
        { kind: 'spell', name: 'Fear Ward', ids: [6346] },
        { kind: 'spell', name: 'Flash Heal', ids: [2061, 9472, 9473, 9474, 10915, 10916, 10917] },
        { kind: 'spell', name: 'Greater Heal', ids: [2060, 10963, 10964, 10965, 25314] },
        { kind: 'spell', name: 'Heal', ids: [2054, 2055, 6063, 6064] },
        {
          kind: 'spell',
          name: 'Holy Fire',
          ids: [14914, 15262, 15263, 15264, 15265, 15266, 15267, 15261],
        },
        {
          kind: 'spell',
          name: 'Holy Nova',
          ids: [15237, 15430, 15431, 27799, 27800, 27801],
          // The healing half that each rank sets off.
          leftOut: [23455, 23458, 23459, 27803, 27804, 27805],
        },
        { kind: 'spell', name: 'Lesser Heal', ids: [2050, 2052, 2053] },
        { kind: 'spell', name: 'Lightwell', ids: [724, 27870, 27871] },
        { kind: 'spell', name: 'Prayer of Healing', ids: [596, 996, 10960, 10961, 25316] },
        { kind: 'spell', name: 'Prayer of Mending', ids: [401859, 1240826, 1240827] },
        {
          kind: 'spell',
          name: 'Renew',
          ids: [139, 6074, 6075, 6076, 6077, 6078, 10927, 10928, 10929, 25315],
        },
        { kind: 'spell', name: 'Resurrection', ids: [2006, 2010, 10880, 10881, 20770] },
        { kind: 'spell', name: 'Smite', ids: [585, 591, 598, 984, 1004, 6060, 10933, 10934] },
      ],
    },
    {
      group: 'priest/shadow',
      entries: [
        {
          kind: 'spell',
          name: 'Dark Sacrifice',
          ids: [1277324, 1277325, 1277326, 1277327, 1277328],
          tags: ['undead'],
        },
        { kind: 'spell', name: 'Devouring Plague', ids: [2944, 19276, 19277, 19278, 19279, 19280] },
        { kind: 'spell', name: 'Fade', ids: [586, 9578, 9579, 9592, 10941, 10942] },
        {
          kind: 'spell',
          name: 'Hex of Weakness',
          ids: [9035, 19281, 19282, 19283, 19284, 19285],
          tags: ['troll'],
        },
        {
          kind: 'spell',
          name: 'Mind Blast',
          ids: [8092, 8102, 8103, 8104, 8105, 8106, 10945, 10946, 10947],
        },
        { kind: 'spell', name: 'Mind Control', ids: [605, 10911, 10912] },
        { kind: 'spell', name: 'Mind Flay', ids: [15407, 17311, 17312, 17313, 17314, 18807] },
        { kind: 'spell', name: 'Mind Soothe', ids: [453, 8192, 10953] },
        { kind: 'spell', name: 'Mind Vision', ids: [2096, 10909] },
        { kind: 'spell', name: 'Prayer of Shadow Protection', ids: [27683] },
        { kind: 'spell', name: 'Psychic Scream', ids: [8122, 8124, 10888, 10890] },
        { kind: 'spell', name: 'Shadow Protection', ids: [976, 10957, 10958] },
        { kind: 'spell', name: 'Shadow Word: Death', ids: [1309595, 1309633, 1309635, 1309636] },
        {
          kind: 'spell',
          name: 'Shadow Word: Pain',
          ids: [589, 594, 970, 992, 2767, 10892, 10893, 10894],
        },
        { kind: 'spell', name: 'Shadowfiend', ids: [401977] },
        { kind: 'spell', name: 'Shadowform', ids: [15473] },
        {
          kind: 'spell',
          name: 'Shadowguard',
          ids: [18137, 19308, 19309, 19310, 19311, 19312],
          // The bolts that hit the attacker, one for each rank.
          leftOut: [28377, 28378, 28379, 28380, 28381, 28382],
          tags: ['troll'],
        },
        { kind: 'spell', name: 'Silence', ids: [15487] },
        {
          kind: 'spell',
          name: 'Touch of Weakness',
          ids: [2652, 19261, 19262, 19264, 19265, 19266],
          // What the attacker suffers, one for each rank.
          leftOut: [2943, 19249, 19251, 19252, 19253, 19254],
          tags: ['undead'],
        },
        { kind: 'spell', name: 'Vampiric Embrace', ids: [15286] },
      ],
    },
    { group: 'priest/general', entries: [{ kind: 'spell', name: 'Shoot', ids: [5019] }] },
  ],
};
