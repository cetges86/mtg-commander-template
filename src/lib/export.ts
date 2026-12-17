import type { Deck } from '../types';
import { CATEGORIES } from './template';

/**
 * Plain decklist text. Without headers it is one "1 Card Name" line per card,
 * which most sites (Moxfield, Archidekt, MTGO) can import.
 */
export function deckToText(deck: Deck, withHeaders: boolean): string {
  const byName = (a: { card: { name: string } }, b: { card: { name: string } }) =>
    a.card.name.localeCompare(b.card.name);
  const lines: string[] = [];

  if (withHeaders) {
    if (deck.commanders.length) {
      lines.push('// Commander');
      deck.commanders.forEach((c) => lines.push(`1 ${c.name}`));
    }
    for (const cat of CATEGORIES) {
      const cards = deck.cards.filter((c) => c.category === cat.id).sort(byName);
      if (!cards.length) continue;
      lines.push('', `// ${cat.label} (${cards.reduce((n, c) => n + c.qty, 0)})`);
      cards.forEach((c) => lines.push(`${c.qty} ${c.card.name}`));
    }
    return lines.join('\n').trim() + '\n';
  }

  deck.commanders.forEach((c) => lines.push(`1 ${c.name}`));
  [...deck.cards].sort(byName).forEach((c) => lines.push(`${c.qty} ${c.card.name}`));
  return lines.join('\n') + '\n';
}

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function safeFilename(name: string): string {
  return (name.trim() || 'deck').replace(/[^\w\- ]+/g, '').replace(/\s+/g, '-').toLowerCase();
}
