import { CLASS_IDS } from '../../src/core/link-numbers.ts';
import type { Curation } from '../catalog.ts';

export const paladin: Curation = {
  menu: [
    {
      id: 'paladin',
      name: 'Paladin',
      class: CLASS_IDS.paladin,
      icon: 626003,
      groups: [
        { id: 'holy', name: 'Holy' },
        { id: 'protection', name: 'Protection' },
        { id: 'retribution', name: 'Retribution' },
        { id: 'general', name: 'General' },
      ],
    },
  ],
  blocks: [
    {
      group: 'paladin/holy',
      entries: [
        {
          kind: 'spell',
          name: 'Blessing of Wisdom',
          ids: [19742, 19850, 19852, 19853, 19854, 25290],
        },
        { kind: 'spell', name: 'Cleanse', ids: [4987] },
        { kind: 'spell', name: 'Consecration', ids: [26573, 20116, 20922, 20923, 20924] },
        { kind: 'spell', name: 'Divine Favor', ids: [20216] },
        { kind: 'spell', name: 'Exorcism', ids: [879, 5614, 5615, 10312, 10313, 10314] },
        { kind: 'spell', name: 'Flash of Light', ids: [19750, 19939, 19940, 19941, 19942, 19943] },
        { kind: 'spell', name: 'Greater Blessing of Wisdom', ids: [25894, 25918] },
        { kind: 'spell', name: 'Hammer of Wrath', ids: [24275, 24274, 24239] },
        {
          kind: 'spell',
          name: 'Holy Light',
          ids: [635, 639, 647, 1026, 1042, 3472, 10328, 10329, 25292],
        },
        { kind: 'spell', name: 'Holy Shock', ids: [1311606, 20473, 20929, 20930] },
        { kind: 'spell', name: 'Holy Wrath', ids: [2812, 10318] },
        { kind: 'spell', name: 'Lay on Hands', ids: [633, 2800, 10310] },
        { kind: 'spell', name: "Light's Vigil", ids: [1310911, 1311590, 1311595] },
        { kind: 'spell', name: 'Oath of Light', ids: [1328548] },
        { kind: 'spell', name: 'Purify', ids: [1152] },
        { kind: 'spell', name: 'Redemption', ids: [7328, 10322, 10324, 20772, 20773] },
        { kind: 'spell', name: 'Seal of Light', ids: [20165, 20347, 20348, 20349] },
        // The owner's word: 20154 is rank 1 and 21084 rank 2 (issue #27). The tables call both rank
        // 1, and 20287 rank 2. That leaves no rank for 20287. Whether it has one is an open question:
        // section 5 of docs/plans/T-06e4-confirmed-ids.md.
        {
          kind: 'spell',
          name: 'Seal of Righteousness',
          ids: [20154, 21084, 20288, 20289, 20290, 20291, 20292, 20293],
          rankByPlace: [21084],
          leftOut: [20287],
        },
        { kind: 'spell', name: 'Seal of Wisdom', ids: [20166, 20356, 20357] },
        { kind: 'spell', name: 'Sense Undead', ids: [5502] },
        { kind: 'spell', name: 'Turn Undead', ids: [2878, 5627, 10326] },
      ],
    },
    {
      group: 'paladin/protection',
      entries: [
        { kind: 'spell', name: 'Blessing of Freedom', ids: [1044] },
        { kind: 'spell', name: 'Blessing of Kings', ids: [20217] },
        { kind: 'spell', name: 'Blessing of Protection', ids: [1022, 5599, 10278] },
        { kind: 'spell', name: 'Blessing of Sacrifice', ids: [6940, 20729] },
        { kind: 'spell', name: 'Concentration Aura', ids: [19746] },
        { kind: 'spell', name: 'Devotion Aura', ids: [465, 10290, 643, 10291, 1032, 10292, 10293] },
        { kind: 'spell', name: 'Divine Intervention', ids: [19752] },
        { kind: 'spell', name: 'Divine Protection', ids: [498, 5573] },
        { kind: 'spell', name: 'Divine Shield', ids: [642, 1020] },
        { kind: 'spell', name: 'Fire Resistance Aura', ids: [19891, 19899, 19900] },
        { kind: 'spell', name: 'Frost Resistance Aura', ids: [19888, 19897, 19898] },
        { kind: 'spell', name: 'Greater Blessing of Kings', ids: [25898] },
        { kind: 'spell', name: 'Hammer of Justice', ids: [853, 5588, 5589, 10308] },
        { kind: 'spell', name: 'Holy Shield', ids: [20925, 20927, 20928, 1239570] },
        { kind: 'spell', name: 'Righteous Fury', ids: [25780] },
        {
          kind: 'spell',
          name: 'Seal of Fury',
          ids: [1311649, 1311656, 20163, 20419, 20421, 20422, 20423],
        },
        { kind: 'spell', name: 'Seal of Justice', ids: [20164] },
        { kind: 'spell', name: 'Shadow Resistance Aura', ids: [19876, 19895, 19896] },
        { kind: 'spell', name: 'Swift Judgement', ids: [1310994] },
        { kind: 'spell', name: "Templar's Bulwark", ids: [1311015] },
      ],
    },
    {
      group: 'paladin/retribution',
      entries: [
        {
          kind: 'spell',
          name: 'Blessing of Might',
          ids: [19740, 19834, 19835, 19836, 19837, 19838, 25291],
        },
        { kind: 'spell', name: 'Greater Blessing of Might', ids: [25782, 25916] },
        {
          kind: 'spell',
          name: 'Holy Strike',
          ids: [679, 678, 1866, 680, 2495, 5569, 10332, 10333],
        },
        { kind: 'spell', name: 'Judgement', ids: [20271] },
        { kind: 'spell', name: 'Repentance', ids: [20066] },
        { kind: 'spell', name: 'Retribution Aura', ids: [7294, 10298, 10299, 10300, 10301] },
        {
          kind: 'spell',
          name: 'Sanctity Aura',
          ids: [20218],
          // SkillLineAbility has no row for this talent.
          talentOnly: true,
        },
        { kind: 'spell', name: 'Seal of Command', ids: [20375, 20915, 20918, 20919, 20920] },
        {
          kind: 'spell',
          name: 'Seal of the Crusader',
          ids: [21082, 20162, 20305, 20306, 20307, 20308],
        },
      ],
    },
    {
      group: 'paladin/general',
      entries: [
        { kind: 'spell', name: 'Summon Charger', ids: [23214] },
        // The one for the Undead.
        { kind: 'spell', name: 'Summon Forsaken Charger', ids: [1296534] },
        // 13819 is the Alliance's, 1279399 the Undead's (issue #27).
        { kind: 'spell', name: 'Summon Warhorse', ids: [13819], alsoIds: [1279399] },
      ],
    },
  ],
};
