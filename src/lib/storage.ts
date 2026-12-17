import type { Deck } from '../types';

const KEY = 'commander-template:v1';

export interface StoredState {
  decks: Deck[];
  activeId: string | null;
}

export function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function newDeck(name = 'Untitled deck'): Deck {
  const now = Date.now();
  return { id: newId(), name, commanders: [], cards: [], createdAt: now, updatedAt: now };
}

export function loadState(): StoredState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredState;
      if (Array.isArray(parsed.decks) && parsed.decks.length) return parsed;
    }
  } catch {
    // Corrupt or unavailable storage: fall through to a fresh state.
  }
  const deck = newDeck();
  return { decks: [deck], activeId: deck.id };
}

export function saveState(state: StoredState): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
