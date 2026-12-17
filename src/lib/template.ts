import type { CategoryId } from '../types';

export interface CategoryDef {
  id: CategoryId;
  label: string;
  /** Lower and upper end of the suggested range. */
  min: number;
  max: number;
  /** How the guideline is written for the user. */
  guide: string;
  blurb: string;
}

/**
 * The deck-building template. It is a guideline only: counts outside these
 * ranges are shown for information and never treated as errors.
 */
export const CATEGORIES: CategoryDef[] = [
  {
    id: 'theme',
    label: 'Theme & Synergy',
    min: 31,
    max: 33,
    guide: '31–33',
    blurb: "Cards that push your commander's game plan.",
  },
  {
    id: 'lands',
    label: 'Lands',
    min: 36,
    max: 39,
    guide: '36–39',
    blurb: 'Your mana base. Cheaper decks can run fewer.',
  },
  {
    id: 'ramp',
    label: 'Ramp',
    min: 9,
    max: 11,
    guide: '9–11',
    blurb: 'Mana rocks, dorks, land searches and treasure.',
  },
  {
    id: 'draw',
    label: 'Card Draw & Advantage',
    min: 9,
    max: 11,
    guide: '~10',
    blurb: 'Spells and engines that refill your hand.',
  },
  {
    id: 'disruption',
    label: 'Disruption',
    min: 9,
    max: 11,
    guide: '~10',
    blurb: 'Targeted removal, counterspells and board wipes.',
  },
];

export const WIPE_GUIDE = { min: 2, max: 4, guide: '2–4' };
export const DECK_SIZE = 100;

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<
  CategoryId,
  CategoryDef
>;

export type GuideStatus = { kind: 'under' | 'ok' | 'over'; text: string };

export function guideStatus(count: number, min: number, max: number): GuideStatus {
  if (count < min) return { kind: 'under', text: `${min - count} more to reach the guide` };
  if (count > max) return { kind: 'over', text: `${count - max} above the guide` };
  return { kind: 'ok', text: 'Within the guide' };
}
