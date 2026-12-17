import { describe, expect, test } from 'vitest';
import raw from './__fixtures__/cards.json';
import { trimCard } from './cardText';
import { categorize } from './categorize';
import { copyLimit, validPair, validateDeck } from './rules';
import { deckToText } from './export';
import type { Card, Deck, DeckCard } from '../types';

const cards = new Map<string, Card>((raw as unknown[]).map((c) => {
  const card = trimCard(c);
  return [card.name.split(' // ')[0], card];
}));
const card = (name: string) => {
  const c = cards.get(name);
  if (!c) throw new Error(`fixture missing: ${name}`);
  return c;
};

describe('categorize', () => {
  const expectations: [string, string, boolean?][] = [
    ['Sol Ring', 'ramp'],
    ['Cultivate', 'ramp'],
    ['Llanowar Elves', 'ramp'],
    ['Dockside Extortionist', 'ramp'],
    ['Smothering Tithe', 'ramp'],
    ['Three Visits', 'ramp'],
    ['Rhystic Study', 'draw'],
    ['Harmonize', 'draw'],
    ['Tireless Tracker', 'draw'],
    ['Skullclamp', 'draw'],
    ['Swords to Plowshares', 'disruption'],
    ['Beast Within', 'disruption'],
    ['Chaos Warp', 'disruption'],
    ['Counterspell', 'disruption'],
    ['Cyclonic Rift', 'disruption'],
    ['Wrath of God', 'disruption', true],
    ['Blasphemous Act', 'disruption', true],
    ['Toxic Deluge', 'disruption', true],
    ['Farewell', 'disruption', true],
    ['Evacuation', 'disruption', true],
    ['Command Tower', 'lands'],
    ['Forest', 'lands'],
    ['Doubling Season', 'theme'],
    ['Craterhoof Behemoth', 'theme'],
    ['Ephemerate', 'theme'],
    ["Emeria's Call", 'theme'],
    ['Shatterskull Smashing', 'disruption'],
  ];
  test.each(expectations)('%s → %s', (name, category, wipe = false) => {
    const r = categorize(card(name));
    expect(r.category).toBe(category);
    expect(r.wipe).toBe(wipe);
  });

  test('spell // land cards get a secondary Lands tag', () => {
    expect(categorize(card("Emeria's Call")).tags).toContain('lands');
  });

  test('targeted removal is not a board wipe', () => {
    expect(categorize(card('Swords to Plowshares')).wipe).toBe(false);
  });

  test('opponent-draw triggers do not count as draw', () => {
    expect(categorize(card('Smothering Tithe')).tags).not.toContain('draw');
  });
});

describe('rules', () => {
  const dc = (name: string, qty = 1): DeckCard => ({ card: card(name), qty, category: 'theme', tags: [], wipe: false });
  const deck = (commanders: string[], list: DeckCard[]): Deck => ({
    id: 'x', name: 'Test', commanders: commanders.map(card), cards: list, createdAt: 0, updatedAt: 0,
  });

  test('copy limits', () => {
    expect(copyLimit(card('Forest'))).toBe(Infinity);
    expect(copyLimit(card('Relentless Rats'))).toBe(Infinity);
    expect(copyLimit(card('Seven Dwarves'))).toBe(7);
    expect(copyLimit(card('Sol Ring'))).toBe(1);
  });

  test('flags banned cards', () => {
    const v = validateDeck(deck(['Atraxa, Praetors\' Voice'], [dc('Mana Crypt'), dc('Dockside Extortionist')]));
    expect(v.flags.get('Mana Crypt')).toContain('Banned');
    expect(v.flags.get('Dockside Extortionist')).toContain('Banned');
  });

  test('flags cards outside the color identity', () => {
    // Tymna is W/B: Harmonize (G) and Counterspell (U) are off-color, Swords is fine.
    const v = validateDeck(deck(['Tymna the Weaver'], [dc('Harmonize'), dc('Counterspell'), dc('Swords to Plowshares')]));
    expect(v.flags.get('Harmonize')).toContain('Outside color identity');
    expect(v.flags.get('Counterspell')).toContain('Outside color identity');
    expect(v.flags.has('Swords to Plowshares')).toBe(false);
  });

  test('singleton, with basic land and "any number" exceptions', () => {
    const v = validateDeck(deck([], [dc('Sol Ring', 2), dc('Forest', 12), dc('Relentless Rats', 20), dc('Seven Dwarves', 8)]));
    expect(v.flags.get('Sol Ring')?.[0]).toMatch(/Singleton/);
    expect(v.flags.has('Forest')).toBe(false);
    expect(v.flags.has('Relentless Rats')).toBe(false);
    expect(v.flags.get('Seven Dwarves')?.[0]).toMatch(/Limit 7/);
  });

  test('commander pairing', () => {
    expect(validPair(card('Thrasios, Triton Hero'), card('Tymna the Weaver'))).toBe(true);
    // Wilson needs a Background; Sophina has Partner—Friends forever.
    expect(validPair(card('Wilson, Refined Grizzly'), card('Sophina, Spearsage Deserter'))).toBe(false);
    expect(validPair(card('Atraxa, Praetors\' Voice'), card('Tymna the Weaver'))).toBe(false);
    const v = validateDeck(deck(['Atraxa, Praetors\' Voice', 'Tymna the Weaver'], []));
    expect(v.issues.some((i) => i.code === 'bad-pair')).toBe(true);
  });

  test('non-legendary cards cannot be commanders, planeswalkers that say so can', () => {
    expect(validateDeck(deck(['Craterhoof Behemoth'], [])).issues.some((i) => i.code === 'not-commander')).toBe(true);
    expect(validateDeck(deck(['Grist, the Hunger Tide'], [])).issues.some((i) => i.code === 'not-commander')).toBe(false);
  });

  test('deck size counts commanders', () => {
    const v = validateDeck(deck(['Atraxa, Praetors\' Voice'], [dc('Forest', 99)]));
    expect(v.total).toBe(100);
    expect(v.issues.some((i) => i.code === 'size')).toBe(false);
  });
});

describe('export', () => {
  test('plain list puts the commander first', () => {
    const d: Deck = {
      id: 'x', name: 'T', createdAt: 0, updatedAt: 0, commanders: [card('Tymna the Weaver')],
      cards: [{ card: card('Sol Ring'), qty: 1, category: 'ramp', tags: [], wipe: false }, { card: card('Forest'), qty: 3, category: 'lands', tags: [], wipe: false }],
    };
    expect(deckToText(d, false)).toBe('1 Tymna the Weaver\n3 Forest\n1 Sol Ring\n');
    expect(deckToText(d, true)).toContain('// Ramp (1)\n1 Sol Ring');
  });
});
