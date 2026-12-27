import type { Curation } from '../catalog.ts';
import { consumables } from './consumables.ts';
import { druid } from './druid.ts';
import { mage } from './mage.ts';
import { paladin } from './paladin.ts';
import { priest } from './priest.ts';
import { racials } from './racials.ts';
import { rogue } from './rogue.ts';
import { shaman } from './shaman.ts';
import { warrior } from './warrior.ts';

/** In the order of the menu. */
const PARTS: readonly Curation[] = [
  warrior,
  paladin,
  rogue,
  priest,
  shaman,
  mage,
  druid,
  racials,
  consumables,
];

export const CURATION: Curation = {
  menu: PARTS.flatMap(({ menu }) => menu),
  blocks: PARTS.flatMap(({ blocks }) => blocks),
};
