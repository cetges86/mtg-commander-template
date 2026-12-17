import type { Card } from '../types';
import { trimCard } from './cardText';

const API = 'https://api.scryfall.com';

export interface SearchResult {
  cards: Card[];
  total: number;
}

/**
 * Full Scryfall search. `query` accepts Scryfall syntax (e.g. "t:creature o:draw").
 * Results are ordered by EDHREC popularity, one printing per card.
 */
export async function searchCards(query: string, signal?: AbortSignal): Promise<SearchResult> {
  const url = `${API}/cards/search?${new URLSearchParams({ q: query, unique: 'cards', order: 'edhrec' })}`;
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (res.status === 404) return { cards: [], total: 0 };
  const body = await res.json();
  if (!res.ok) throw new Error(body?.details ?? `Scryfall error ${res.status}`);
  return { cards: (body.data ?? []).map(trimCard), total: body.total_cards ?? 0 };
}

/** Scryfall query fragment restricting results to a color identity. */
export function identityFilter(ci: string[]): string {
  return ci.length ? `id<=${ci.join('').toLowerCase()}` : 'id:c';
}
