import type { Curation } from '../catalog.ts';

/** The number in links, the client's command, its name, and the text for the key if it needs one. */
type Binding = readonly [number: number, command: string, name: string, short?: string];

interface BindingGroup {
  readonly id: string;
  readonly name: string;
  /** The client has no icons for bindings, so a group shares that of an item. */
  readonly icon: number;
  readonly bindings: readonly Binding[];
}

/** Bindings that differ only in the number at the end, which counts up from 1. */
function row(from: number, count: number, command: string, name: string): readonly Binding[] {
  return Array.from({ length: count }, (_, i) => [
    from + i,
    `${command}${i + 1}`,
    `${name} ${i + 1}`,
  ]);
}

const ACTION_BAR_ICON = 133015; // Harvester Override Signalcaster

/** Action Bar 2 to 8. The commands count from 1. */
function actionBar(bar: number, from: number): BindingGroup {
  const name = `Action Bar ${bar}`;
  const bindings = row(from, 12, `MULTIACTIONBAR${bar - 1}BUTTON`, `${name} Button`);
  return { id: `action-bar-${bar}`, name, icon: ACTION_BAR_ICON, bindings };
}

// Every binding of the game's Key Bindings window. The groups follow the client's binding files; the
// window has another order. docs/data-sources.md says where the list comes from.
//
// Links hold the numbers, so none is changed or used again (N1). A new binding gets the next free
// one, whatever its group, and goes into docs/link-format.md and function-numbers.json too.
const GROUPS: readonly BindingGroup[] = [
  {
    id: 'movement-keys',
    name: 'Movement Keys',
    icon: 132539, // Tattered Cloth Boots
    bindings: [
      [1, 'MOVEANDSTEER', 'Move and Steer'],
      [2, 'MOVEFORWARD', 'Move Forward'],
      [3, 'MOVEBACKWARD', 'Move Backward'],
      [4, 'TURNLEFT', 'Turn Left'],
      [5, 'TURNRIGHT', 'Turn Right'],
      [6, 'STRAFELEFT', 'Strafe Left'],
      [7, 'STRAFERIGHT', 'Strafe Right'],
      [8, 'JUMP', 'Jump'],
      [9, 'SITORSTAND', 'Sit/Move Down'],
      [10, 'TOGGLESHEATH', 'Sheath/Unsheath Weapon'],
      [11, 'TOGGLEAUTORUN', 'Toggle Autorun'],
      [12, 'STARTAUTORUN', 'Start Autorun'],
      [13, 'STOPAUTORUN', 'Stop Autorun'],
      [14, 'PITCHUP', 'Pitch Up'],
      [15, 'PITCHDOWN', 'Pitch Down'],
      [16, 'TOGGLERUN', 'Toggle Run/Walk'],
      [17, 'FOLLOWTARGET', 'Follow Target'],
    ],
  },
  {
    id: 'chat',
    name: 'Chat',
    icon: 133471, // A Dusty Unsent Letter
    bindings: [
      [18, 'OPENCHAT', 'Open Chat'],
      [19, 'OPENCHATSLASH', 'Open Chat Slash'],
      [20, 'CHATPAGEUP', 'Chat Page Up'],
      [21, 'CHATPAGEDOWN', 'Chat Page Down'],
      [22, 'CHATBOTTOM', 'Chat Bottom'],
      [23, 'REPLY', 'Chat Reply'],
      [24, 'REPLY2', 'Re-Whisper'],
      [25, 'COMBATLOGPAGEUP', 'Combat Log Page Up'],
      [26, 'COMBATLOGPAGEDOWN', 'Combat Log Page Down'],
      [27, 'COMBATLOGBOTTOM', 'Combat Log Bottom'],
      [28, 'TOGGLE_VOICE_SELF_MUTE', 'Voice Chat: Toggle Mute Self'],
      [29, 'TOGGLE_VOICE_SELF_DEAFEN', 'Voice Chat: Toggle Deafen Self'],
      [30, 'TOGGLE_VOICE_PUSH_TO_TALK', 'Voice Chat: Push to Talk'],
      [31, 'TEXT_TO_SPEECH_STOP', 'Stop Text To Speech Playback'],
    ],
  },
  {
    id: 'action-bar',
    name: 'Action Bar',
    icon: ACTION_BAR_ICON,
    bindings: [
      ...row(32, 12, 'ACTIONBUTTON', 'Action Button'),
      ...row(44, 10, 'SHAPESHIFTBUTTON', 'Special Action Button'),
      ...row(54, 10, 'BONUSACTIONBUTTON', 'Pet Action Button'),
      ...row(64, 6, 'ACTIONPAGE', 'Action Page'),
      [70, 'PREVIOUSACTIONPAGE', 'Previous Action Bar'],
      [71, 'NEXTACTIONPAGE', 'Next Action Bar'],
      [72, 'TOGGLEACTIONBARLOCK', 'Toggle ActionBar Lock'],
      [73, 'TOGGLEAUTOSELFCAST', 'Toggle Auto Self Cast'],
    ],
  },
  actionBar(2, 74),
  actionBar(3, 86),
  actionBar(4, 98),
  actionBar(5, 110),
  actionBar(6, 122),
  actionBar(7, 134),
  actionBar(8, 146),
  {
    id: 'targeting',
    name: 'Targeting',
    icon: 134440, // Ornate Spyglass
    bindings: [
      [158, 'TARGETNEARESTENEMY', 'Target Nearest Enemy'],
      [159, 'TARGETPREVIOUSENEMY', 'Target Previous Enemy'],
      [160, 'TARGETSCANENEMY', 'Target Scan Enemy (Hold)'],
      [161, 'TARGETNEARESTFRIEND', 'Target Nearest Friend'],
      [162, 'TARGETPREVIOUSFRIEND', 'Target Previous Friend'],
      [163, 'TARGETNEARESTENEMYPLAYER', 'Target Nearest Enemy Player'],
      [164, 'TARGETPREVIOUSENEMYPLAYER', 'Target Previous Enemy Player'],
      [165, 'TARGETNEARESTFRIENDPLAYER', 'Target Nearest Friendly Player'],
      [166, 'TARGETPREVIOUSFRIENDPLAYER', 'Target Previous Friendly Player'],
      [167, 'TARGETSELF', 'Target Self'],
      ...row(168, 4, 'TARGETPARTYMEMBER', 'Target Party Member'),
      [172, 'TARGETPET', 'Target Pet'],
      ...row(173, 4, 'TARGETPARTYPET', 'Target Party Pet'),
      [177, 'TARGETLASTHOSTILE', 'Target Last Hostile'],
      [178, 'TARGETLASTTARGET', 'Target Last Target'],
      [179, 'NAMEPLATES', 'Show Enemy Nameplates'],
      [180, 'FRIENDNAMEPLATES', 'Show Friendly Nameplates'],
      [181, 'ALLNAMEPLATES', 'Show All Nameplates'],
      [182, 'INTERACTMOUSEOVER', 'Interact With Mouseover'],
      [183, 'INTERACTTARGET', 'Interact With Target'],
      [184, 'ASSISTTARGET', 'Assist Target'],
      [185, 'ATTACKTARGET', 'Attack Target'],
      [186, 'STARTATTACK', 'Start Attack'],
      [187, 'PETATTACK', 'Pet Attack'],
      [188, 'FOCUSTARGET', 'Focus Target'],
      [189, 'TARGETFOCUS', 'Target Focus'],
      [190, 'TARGETMOUSEOVER', 'Target Mouseover'],
      [191, 'TARGETTALKER', 'Target Current Talker'],
    ],
  },
  {
    id: 'interface-panel',
    name: 'Interface Panel',
    icon: 133741, // Codex of Renew
    bindings: [
      [192, 'TOGGLEGAMEMENU', 'Toggle Game Menu'],
      [193, 'TOGGLEBACKPACK', 'Toggle Backpack'],
      [194, 'TOGGLEREAGENTBAG1', 'Toggle Reagent Bag'],
      ...row(195, 4, 'TOGGLEBAG', 'Toggle Bag'),
      [199, 'OPENALLBAGS', 'Open All Bags'],
      [200, 'TOGGLECHARACTER0', 'Toggle Character Pane'],
      [201, 'TOGGLECHARACTER2', 'Toggle Reputation Pane'],
      [202, 'TOGGLECURRENCY', 'Toggle Currency Frame'],
      [203, 'TOGGLECHARACTER4', 'Toggle PVP Pane'],
      [204, 'TOGGLESPELLBOOK', 'Toggle Spellbook'],
      [205, 'TOGGLEPROFESSIONBOOK', 'Toggle Profession Book'],
      [206, 'TOGGLELEGACYSYSTEM', 'Toggle Legacy Pane'],
      [207, 'TOGGLEPETBOOK', 'Toggle Pet Spellbook'],
      [208, 'TOGGLETALENTS', 'Toggle Talent Pane'],
      [209, 'TOGGLECOOLDOWNVIEWERSETTINGS', 'Toggle Cooldown Settings'],
      [210, 'TOGGLEQUESTLOG', 'Toggle Quest Log'],
      [211, 'TOGGLEWORLDMAP', 'Toggle World Map Pane'],
      [212, 'TOGGLEWORLDMAPSIZE', 'Toggle World Map Size'],
      [213, 'TOGGLEMINIMAP', 'Toggle Minimap'],
      [214, 'TOGGLEBATTLEFIELDMINIMAP', 'Toggle Zone Map'],
      [215, 'TOGGLEWORLDSTATESCORES', 'Toggle Score Screen'],
      [216, 'TOGGLEGUILDTAB', 'Toggle Guild & Communities'],
      [217, 'TOGGLESOCIAL', 'Toggle Social Pane'],
      [218, 'TOGGLEFRIENDSTAB', 'Toggle Friends Pane'],
      [219, 'TOGGLEWHOTAB', 'Toggle Who Pane'],
      [220, 'TOGGLECHATTAB', 'Toggle Chat Pane'],
      [221, 'TOGGLERAIDTAB', 'Toggle Raid Pane'],
      [222, 'TOGGLETEXTTOSPEECH', 'Toggle Text To Speech Config'],
      [223, 'TOGGLECOLLECTIONS', 'Toggle Collections'],
      [224, 'TOGGLECOLLECTIONSMOUNTJOURNAL', 'Toggle Mount Journal'],
      [225, 'TOGGLECOLLECTIONSPETJOURNAL', 'Toggle Pet Journal'],
      [226, 'TOGGLECOLLECTIONSTOYBOX', 'Toggle Toy Box'],
      [227, 'TOGGLECOLLECTIONSWARDROBE', 'Toggle Appearances'],
      [266, 'TOGGLEGROUPFINDER', 'Toggle Group Finder'],
    ],
  },
  {
    id: 'miscellaneous',
    name: 'Miscellaneous',
    icon: 134063, // Gyromechanic Gear
    bindings: [
      [228, 'STOPCASTING', 'Stop Casting'],
      [229, 'STOPATTACK', 'Stop Attacking'],
      [230, 'DISMOUNT', 'Dismount'],
      [231, 'MINIMAPZOOMIN', 'Minimap Zoom In'],
      [232, 'MINIMAPZOOMOUT', 'Minimap Zoom Out'],
      [233, 'TOGGLEMUSIC', 'Toggle Music'],
      [234, 'TOGGLESOUND', 'Toggle Sound'],
      [235, 'MASTERVOLUMEUP', 'Master Volume Up'],
      [236, 'MASTERVOLUMEDOWN', 'Master Volume Down'],
      [237, 'TOGGLEUI', 'Toggle User Interface'],
      [238, 'TOGGLEFPS', 'Toggle Framerate Display'],
      [239, 'SCREENSHOT', 'Screen Shot'],
      [240, 'ITEMCOMPARISONCYCLING', 'Item Comparison Cycling'],
      [241, 'TOGGLEGRAPHICSSETTINGS', 'Toggle Graphics Settings'],
      [242, 'TOGGLESELFHIGHLIGHT', 'Toggle Self Highlight'],
      [243, 'TOGGLEWINDOWED', 'Toggle Windowed Mode'],
    ],
  },
  {
    id: 'camera',
    name: 'Camera',
    icon: 133884, // Murloc Eye
    bindings: [
      [244, 'NEXTVIEW', 'Next View'],
      [245, 'PREVVIEW', 'Previous View'],
      [246, 'CAMERAZOOMIN', 'Zoom In'],
      [247, 'CAMERAZOOMOUT', 'Zoom Out'],
      ...row(248, 5, 'SETVIEW', 'Set View'),
      ...row(253, 5, 'SAVEVIEW', 'Save View'),
      ...row(258, 5, 'RESETVIEW', 'Reset View'),
      [263, 'FLIPCAMERAYAW', 'Flip Camera'],
      [264, 'CENTERCAMERA', 'Center Camera'],
    ],
  },
  {
    id: 'ping-system',
    name: 'Ping System',
    icon: 133706, // Shay's Bell
    // The client calls 268 to 271 "Attack", "Warning", "On My Way" and "Assist". That says too little
    // on a key or in the search, and "Attack" is also a spell.
    bindings: [
      [267, 'TOGGLEPINGLISTENER', 'Ping'],
      [268, 'PINGATTACK', 'Ping: Attack', 'PAt'],
      [269, 'PINGWARNING', 'Ping: Warning'],
      [270, 'PINGONMYWAY', 'Ping: On My Way', 'OMW'],
      [271, 'PINGASSIST', 'Ping: Assist', 'PAs'],
      [272, 'TOGGLEPINGTARGET', 'Toggle Ping Target'],
    ],
  },
  {
    id: 'vehicle-controls',
    name: 'Vehicle Controls',
    icon: 132261, // Pinto Bridle
    bindings: [[265, 'VEHICLEEXIT', 'Exit Vehicle']],
  },
];

export const BINDINGS: readonly Binding[] = GROUPS.flatMap(({ bindings }) => bindings);

export const functions: Curation = {
  menu: [
    {
      id: 'functions',
      name: 'Game Functions',
      groups: GROUPS.map(({ id, name }) => ({ id, name })),
    },
  ],
  blocks: [
    ...GROUPS.map(({ id, icon, bindings }) => ({
      group: `functions/${id}`,
      entries: bindings.map(([number, , name, short]) => {
        return { kind: 'function' as const, name, ...(short && { short }), ids: [number], icon };
      }),
    })),
    {
      group: 'functions/targeting',
      entries: [
        // A spell, not a binding. The tables give it "no icon"; this is a sword's.
        { kind: 'spell', name: 'Attack', ids: [6603], icon: 135274 },
      ],
    },
  ],
};
