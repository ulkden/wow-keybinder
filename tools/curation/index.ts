import type { Curation } from '../catalog.ts';
import { consumables } from './consumables.ts';
import { mage } from './mage.ts';
import { racials } from './racials.ts';

/** In the order of the menu. */
const PARTS: readonly Curation[] = [mage, racials, consumables];

export const CURATION: Curation = {
  menu: PARTS.flatMap(({ menu }) => menu),
  blocks: PARTS.flatMap(({ blocks }) => blocks),
};
