import type { Curation } from '../catalog.ts';
import { consumables } from './consumables.ts';
import { druid } from './druid.ts';
import { functions } from './functions.ts';
import { gear } from './gear.ts';
import { hunter } from './hunter.ts';
import { macro } from './macro.ts';
import { mage } from './mage.ts';
import { markers } from './markers.ts';
import { paladin } from './paladin.ts';
import { priest } from './priest.ts';
import { racials } from './racials.ts';
import { rogue } from './rogue.ts';
import { shaman } from './shaman.ts';
import { utility } from './utility.ts';
import { warlock } from './warlock.ts';
import { warrior } from './warrior.ts';

/** In the order of the menu. */
const PARTS: readonly Curation[] = [
  warrior,
  paladin,
  hunter,
  rogue,
  priest,
  shaman,
  mage,
  warlock,
  druid,
  racials,
  consumables,
  gear,
  utility,
  functions,
  markers,
  macro,
];

export const CURATION: Curation = {
  menu: PARTS.flatMap(({ menu }) => menu),
  blocks: PARTS.flatMap(({ blocks }) => blocks),
};
