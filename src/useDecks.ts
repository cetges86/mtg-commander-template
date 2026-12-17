import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Card, CategoryId, Deck, DeckCard } from './types';
import { loadState, newDeck, saveState, type StoredState } from './lib/storage';
import { categorize } from './lib/categorize';

/** All deck state and the operations on it, persisted to localStorage. */
export function useDecks() {
  const [state, setState] = useState<StoredState>(loadState);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    setSaveFailed(!saveState(state));
  }, [state]);

  const deck = useMemo(
    () => state.decks.find((d) => d.id === state.activeId) ?? state.decks[0],
    [state],
  );

  const updateDeck = useCallback(
    (fn: (d: Deck) => Deck) =>
      setState((s) => ({
        ...s,
        decks: s.decks.map((d) => (d.id === deck.id ? { ...fn(d), updatedAt: Date.now() } : d)),
      })),
    [deck.id],
  );

  const updateCard = useCallback(
    (name: string, fn: (c: DeckCard) => DeckCard | null) =>
      updateDeck((d) => ({
        ...d,
        cards: d.cards.flatMap((c) => {
          if (c.card.name !== name) return [c];
          const next = fn(c);
          return next && next.qty > 0 ? [next] : [];
        }),
      })),
    [updateDeck],
  );

  return {
    decks: state.decks,
    deck,
    saveFailed,

    selectDeck: (id: string) => setState((s) => ({ ...s, activeId: id })),
    createDeck: () => {
      const d = newDeck();
      setState((s) => ({ decks: [...s.decks, d], activeId: d.id }));
    },
    renameDeck: (name: string) => updateDeck((d) => ({ ...d, name })),
    deleteDeck: () =>
      setState((s) => {
        const rest = s.decks.filter((d) => d.id !== deck.id);
        const decks = rest.length ? rest : [newDeck()];
        return { decks, activeId: decks[0].id };
      }),

    setCommander: (card: Card, slot: 0 | 1) =>
      updateDeck((d) => {
        const commanders = [...d.commanders];
        commanders[slot] = card;
        return { ...d, commanders: commanders.filter(Boolean) };
      }),
    removeCommander: (name: string) =>
      updateDeck((d) => ({ ...d, commanders: d.commanders.filter((c) => c.name !== name) })),

    /** Add a card, auto-sorted into the template. Adding a card already in the deck raises its quantity. */
    addCard: (card: Card) =>
      updateDeck((d) => {
        const existing = d.cards.find((c) => c.card.name === card.name);
        if (existing) {
          return { ...d, cards: d.cards.map((c) => (c === existing ? { ...c, qty: c.qty + 1 } : c)) };
        }
        return { ...d, cards: [...d.cards, { card, qty: 1, ...categorize(card) }] };
      }),
    setQty: (name: string, qty: number) => updateCard(name, (c) => ({ ...c, qty })),
    removeCard: (name: string) => updateCard(name, () => null),
    moveCard: (name: string, category: CategoryId) =>
      updateCard(name, (c) => ({
        ...c,
        category,
        tags: c.tags.filter((t) => t !== category),
      })),
    toggleTag: (name: string, tag: CategoryId) =>
      updateCard(name, (c) => ({
        ...c,
        tags: c.tags.includes(tag) ? c.tags.filter((t) => t !== tag) : [...c.tags, tag],
      })),
    setWipe: (name: string, wipe: boolean) => updateCard(name, (c) => ({ ...c, wipe })),
    resetCategory: (name: string) => updateCard(name, (c) => ({ ...c, ...categorize(c.card) })),
  };
}

export type DeckApi = ReturnType<typeof useDecks>;
