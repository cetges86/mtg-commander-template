export type CategoryId = 'theme' | 'lands' | 'ramp' | 'draw' | 'disruption';

export interface ImageUris {
  small: string;
  normal: string;
  large: string;
  art_crop?: string;
}

export interface CardFace {
  name: string;
  mana_cost?: string;
  type_line?: string;
  oracle_text?: string;
  colors?: string[];
  image_uris?: ImageUris;
}

/** The subset of a Scryfall card object that the app keeps. */
export interface Card {
  id: string;
  oracle_id?: string;
  name: string;
  layout?: string;
  mana_cost?: string;
  cmc: number;
  type_line: string;
  oracle_text?: string;
  colors?: string[];
  color_identity: string[];
  keywords: string[];
  legalities: Record<string, string>;
  game_changer?: boolean;
  image_uris?: ImageUris;
  card_faces?: CardFace[];
  scryfall_uri?: string;
}

export interface DeckCard {
  card: Card;
  qty: number;
  /** The one category this card counts toward. */
  category: CategoryId;
  /** Other categories the card also fits (shown as ghost copies, not counted). */
  tags: CategoryId[];
  /** Board wipe flag, used for the sub-count in the Disruption panel. */
  wipe: boolean;
}

export interface Deck {
  id: string;
  name: string;
  commanders: Card[];
  cards: DeckCard[];
  createdAt: number;
  updatedAt: number;
}

export type GroupBy = 'template' | 'type' | 'color' | 'mv';
export type SortBy = 'name' | 'mv' | 'color' | 'type';
export type ViewMode = 'stacks' | 'grid' | 'list';
