import { describe, expect, test } from 'vitest';
import raw from './__fixtures__/cards.json';
import creatureTypes from './__fixtures__/creature-types.json';
import { trimCard } from './cardText';
import { edhrecSlug, edhrecUrl, roleSearches, themeSuggestions } from './commanderIdeas';

const card = (prefix: string) => {
  const c = (raw as { name: string }[]).find((x) => x.name.startsWith(prefix));
  if (!c) throw new Error(`fixture missing: ${prefix}`);
  return trimCard(c);
};
const labels = (prefix: string) => themeSuggestions([card(prefix)], creatureTypes).map((s) => s.label);

describe('EDHREC links', () => {
  test('slugs', () => {
    expect(edhrecSlug("Atraxa, Praetors' Voice")).toBe('atraxa-praetors-voice');
    expect(edhrecSlug('Lim-Dûl the Necromancer')).toBe('lim-dul-the-necromancer');
    expect(edhrecSlug('Esika, God of the Tree // The Prismatic Bridge')).toBe('esika-god-of-the-tree');
  });
  test('partners are joined alphabetically', () => {
    expect(edhrecUrl([card('Tymna'), card('Thrasios')])).toBe(
      'https://edhrec.com/commanders/thrasios-triton-hero-tymna-the-weaver',
    );
  });
});

describe('theme suggestions', () => {
  test('tribal commanders', () => {
    expect(labels('Krenko')).toContain('Goblins');
    expect(labels('Lathril')).toContain('Elves');
    expect(labels('Edgar Markov')).toContain('Vampires');
  });
  test('mechanical themes', () => {
    expect(labels('Meren')).toEqual(expect.arrayContaining(['Sac outlets', 'Reanimation']));
    expect(labels('Tatyova')).toContain('Landfall');
    expect(labels('Talrand')).toContain('Spell payoffs');
    expect(labels('Atraxa')).toEqual(expect.arrayContaining(['+1/+1 counters', 'Proliferate']));
  });
  test("a commander's own keywords are not a theme", () => {
    expect(labels('Atraxa')).not.toContain('Lifegain');
    expect(labels('Atraxa')).not.toContain('Flyers');
    expect(labels('Tymna')).not.toContain('Lifegain');
  });
  test('mentioning "a land card" is not a landfall theme', () => {
    expect(labels('Thrasios')).not.toContain('Landfall');
  });
  test('"whenever you cast a <type> spell" is not spellslinger', () => {
    expect(labels('Edgar Markov')).not.toContain('Spell payoffs');
    expect(labels('Sram')).not.toContain('Spell payoffs');
    expect(labels('Sram')).toEqual(expect.arrayContaining(['Auras', 'Equipment']));
  });
  test('tribe search uses word boundaries so "elf" does not match "itself"', () => {
    const q = themeSuggestions([card('Lathril')], creatureTypes).find((s) => s.label === 'Elf support')!.query;
    expect(q).toBe('o:/\\belf\\b|\\belves\\b/ -t:"Elf"');
  });
});

describe('role searches', () => {
  test('counterspells only for blue decks', () => {
    expect(roleSearches(['W', 'B']).map((s) => s.label)).not.toContain('Counterspells');
    expect(roleSearches(['U']).map((s) => s.label)).toContain('Counterspells');
  });
});
