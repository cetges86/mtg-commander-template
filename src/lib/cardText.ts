import type { Card, ImageUris } from '../types';

/** Type line of the front face (what the card is while in your library). */
export function frontType(card: Card): string {
  return card.card_faces?.[0]?.type_line ?? card.type_line;
}

/** All rules text on the card, every face included. */
export function fullOracle(card: Card): string {
  if (card.card_faces?.length && !card.oracle_text) {
    return card.card_faces.map((f) => f.oracle_text ?? '').join('\n');
  }
  return card.oracle_text ?? '';
}

/** Lower-case rules text without reminder text, with the card's own name replaced by "~". */
export function normalizedOracle(card: Card): string {
  let text = fullOracle(card).replace(/\([^)]*\)/g, '');
  const names = [card.name, ...(card.card_faces?.map((f) => f.name) ?? [])];
  for (const n of names) {
    if (n) text = text.split(n).join('~');
  }
  return text.toLowerCase().replace(/’/g, "'");
}

export function cardColors(card: Card): string[] {
  return card.colors ?? card.card_faces?.[0]?.colors ?? [];
}

export function imageFor(card: Card, size: keyof ImageUris = 'normal', face = 0): string | undefined {
  if (card.image_uris) return card.image_uris[size];
  return card.card_faces?.[face]?.image_uris?.[size];
}

export function isDoubleFacedImage(card: Card): boolean {
  return !card.image_uris && (card.card_faces?.filter((f) => f.image_uris).length ?? 0) > 1;
}

export function isBasicLand(card: Card): boolean {
  return /\bbasic\b/i.test(card.type_line) && /\bland\b/i.test(card.type_line);
}

const TYPE_ORDER = [
  'Creature',
  'Planeswalker',
  'Battle',
  'Instant',
  'Sorcery',
  'Artifact',
  'Enchantment',
  'Land',
] as const;
export type PrimaryType = (typeof TYPE_ORDER)[number] | 'Other';
export const PRIMARY_TYPES: PrimaryType[] = [...TYPE_ORDER, 'Other'];

/** The single type used for grouping. Lands win over everything except creatures (e.g. Dryad Arbor). */
export function primaryType(card: Card): PrimaryType {
  const t = frontType(card);
  if (/\bCreature\b/.test(t)) return 'Creature';
  if (/\bLand\b/.test(t)) return 'Land';
  for (const type of TYPE_ORDER) if (new RegExp(`\\b${type}\\b`).test(t)) return type;
  return 'Other';
}

export const COLOR_ORDER = ['W', 'U', 'B', 'R', 'G'];
export const COLOR_NAMES: Record<string, string> = {
  W: 'White',
  U: 'Blue',
  B: 'Black',
  R: 'Red',
  G: 'Green',
  M: 'Multicolor',
  C: 'Colorless',
};

/** "W", "U", … for mono-coloured, "M" for multicolour, "C" for colourless. */
export function colorKey(card: Card): string {
  const c = cardColors(card);
  if (c.length === 0) return 'C';
  if (c.length > 1) return 'M';
  return c[0];
}

/** Trim a raw Scryfall card object to the fields the app stores. */
export function trimCard(raw: any): Card {
  const pickImages = (u: any): ImageUris | undefined =>
    u ? { small: u.small, normal: u.normal, large: u.large, art_crop: u.art_crop } : undefined;
  return {
    id: raw.id,
    oracle_id: raw.oracle_id,
    name: raw.name,
    layout: raw.layout,
    mana_cost: raw.mana_cost ?? raw.card_faces?.[0]?.mana_cost,
    cmc: raw.cmc ?? 0,
    type_line: raw.type_line ?? raw.card_faces?.map((f: any) => f.type_line).join(' // ') ?? '',
    oracle_text: raw.oracle_text,
    colors: raw.colors,
    color_identity: raw.color_identity ?? [],
    keywords: raw.keywords ?? [],
    legalities: { commander: raw.legalities?.commander ?? 'not_legal' },
    game_changer: raw.game_changer || undefined,
    image_uris: pickImages(raw.image_uris),
    card_faces: raw.card_faces?.map((f: any) => ({
      name: f.name,
      mana_cost: f.mana_cost,
      type_line: f.type_line,
      oracle_text: f.oracle_text,
      colors: f.colors,
      image_uris: pickImages(f.image_uris),
    })),
    scryfall_uri: raw.scryfall_uri,
  };
}
