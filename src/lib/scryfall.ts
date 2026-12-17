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

const TYPES_KEY = 'scryfall:creature-types';
const TYPES_MAX_AGE = 1000 * 60 * 60 * 24 * 30;

/** Every creature type, from Scryfall's catalog. Cached in localStorage for 30 days. */
export async function fetchCreatureTypes(): Promise<string[]> {
  try {
    const cached = JSON.parse(localStorage.getItem(TYPES_KEY) ?? 'null');
    if (cached && Date.now() - cached.at < TYPES_MAX_AGE) return cached.data;
  } catch {
    // ignore unreadable cache
  }
  const res = await fetch(`${API}/catalog/creature-types`, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Scryfall error ${res.status}`);
  const data: string[] = (await res.json()).data ?? [];
  try {
    localStorage.setItem(TYPES_KEY, JSON.stringify({ at: Date.now(), data }));
  } catch {
    // storage full or unavailable: fine, just refetch next time
  }
  return data;
}
