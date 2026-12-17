import type { Card, Deck } from '../types';
import { frontType, fullOracle, isBasicLand } from './cardText';
import { DECK_SIZE } from './template';

/**
 * Commander format rule checks. These flag real rule problems (bans, colour
 * identity, singleton, deck size, commander eligibility). Deviating from the
 * deck-building template is never reported here.
 */
export type Severity = 'error' | 'warning' | 'info';

export interface Issue {
  code: string;
  severity: Severity;
  message: string;
  cards?: string[];
}

export interface Validation {
  issues: Issue[];
  /** Card name → short flags to show on the card tile. */
  flags: Map<string, string[]>;
  colorIdentity: string[];
  total: number;
}

const WORD_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
};

/** How many copies of a card a deck may contain. */
export function copyLimit(card: Card): number {
  if (isBasicLand(card)) return Infinity;
  const text = fullOracle(card);
  if (/a deck can have any number of cards named/i.test(text)) return Infinity;
  const m = text.match(/a deck can have up to (\w+) cards named/i);
  if (m) return WORD_NUMBERS[m[1].toLowerCase()] ?? (Number(m[1]) || 1);
  return 1;
}

function oracleLines(card: Card): string[] {
  return fullOracle(card)
    .replace(/\([^)]*\)/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

export function canBeCommander(card: Card): boolean {
  const t = frontType(card);
  const text = fullOracle(card);
  if (/\bLegendary\b/.test(t) && /\bCreature\b/.test(t)) return true;
  // e.g. Grist, the Hunger Tide is a creature everywhere but the battlefield.
  if (/\bLegendary\b/.test(t) && /isn't on the battlefield, it's a [^.]*\bcreature\b/i.test(text)) return true;
  return /can be your commander/i.test(text);
}

export function isBackground(card: Card): boolean {
  return /\bBackground\b/.test(frontType(card));
}

/** Partner-style abilities that allow a second commander. */
export function pairingAbility(card: Card) {
  const lines = oracleLines(card);
  const partnerWith = lines.map((l) => l.match(/^Partner with (.+)$/i)?.[1]).find(Boolean);
  const partnerGroup = lines.map((l) => l.match(/^Partner\s*[—-]\s*(.+)$/i)?.[1]).find(Boolean);
  return {
    partner: lines.some((l) => /^Partner$/i.test(l)),
    partnerWith,
    partnerGroup,
    friendsForever: lines.some((l) => /^Friends forever$/i.test(l)),
    chooseBackground: lines.some((l) => /^Choose a Background$/i.test(l)),
    doctorsCompanion: lines.some((l) => /^Doctor's companion$/i.test(l.replace(/’/g, "'"))),
    isDoctor: /\bTime Lord Doctor\b/.test(frontType(card)),
    isBackground: isBackground(card),
  };
}

/** Whether a card could have a second commander alongside it. */
export function allowsSecondCommander(card: Card): boolean {
  const p = pairingAbility(card);
  return !!(p.partner || p.partnerWith || p.partnerGroup || p.friendsForever || p.chooseBackground || p.doctorsCompanion || p.isDoctor);
}

export function validPair(a: Card, b: Card): boolean {
  const pa = pairingAbility(a);
  const pb = pairingAbility(b);
  if (pa.partner && pb.partner) return true;
  if (pa.partnerWith && pa.partnerWith === b.name && pb.partnerWith === a.name) return true;
  if (pa.partnerGroup && pa.partnerGroup === pb.partnerGroup) return true;
  if (pa.friendsForever && pb.friendsForever) return true;
  if ((pa.chooseBackground && pb.isBackground) || (pb.chooseBackground && pa.isBackground)) return true;
  if ((pa.doctorsCompanion && pb.isDoctor) || (pb.doctorsCompanion && pa.isDoctor)) return true;
  return false;
}

export function deckColorIdentity(deck: Deck): string[] {
  const ci = new Set<string>();
  for (const c of deck.commanders) c.color_identity.forEach((x) => ci.add(x));
  return ['W', 'U', 'B', 'R', 'G'].filter((x) => ci.has(x));
}

export function deckTotal(deck: Deck): number {
  return deck.commanders.length + deck.cards.reduce((n, c) => n + c.qty, 0);
}

export function validateDeck(deck: Deck): Validation {
  const issues: Issue[] = [];
  const flags = new Map<string, string[]>();
  const flag = (name: string, f: string) => flags.set(name, [...(flags.get(name) ?? []), f]);
  const ci = deckColorIdentity(deck);
  const total = deckTotal(deck);

  // Commander checks
  if (deck.commanders.length === 0) {
    issues.push({ code: 'no-commander', severity: 'info', message: 'Choose a commander to set your color identity.' });
  }
  if (deck.commanders.length > 2) {
    issues.push({ code: 'too-many-commanders', severity: 'error', message: 'A deck can have at most two commanders.' });
  }
  for (const c of deck.commanders) {
    const secondBackground = deck.commanders.length === 2 && isBackground(c);
    if (!canBeCommander(c) && !secondBackground) {
      issues.push({ code: 'not-commander', severity: 'error', message: `${c.name} can't be a commander (it must be a legendary creature).`, cards: [c.name] });
      flag(c.name, 'Not a valid commander');
    }
    if (c.legalities.commander === 'banned') {
      issues.push({ code: 'banned', severity: 'error', message: `${c.name} is banned in Commander.`, cards: [c.name] });
      flag(c.name, 'Banned');
    }
  }
  if (deck.commanders.length === 2 && !validPair(deck.commanders[0], deck.commanders[1])) {
    const names = deck.commanders.map((c) => c.name);
    issues.push({ code: 'bad-pair', severity: 'error', message: `${names.join(' and ')} can't be paired as commanders (they need Partner, Friends forever, Choose a Background or a similar ability).`, cards: names });
    names.forEach((n) => flag(n, 'Invalid commander pair'));
  }

  // Legality and colour identity of the 99
  const banned: string[] = [];
  const notLegal: string[] = [];
  const offColor: string[] = [];
  for (const { card } of deck.cards) {
    const legality = card.legalities.commander;
    if (legality === 'banned') {
      banned.push(card.name);
      flag(card.name, 'Banned');
    } else if (legality === 'not_legal') {
      notLegal.push(card.name);
      flag(card.name, 'Not legal');
    }
    if (deck.commanders.length > 0 && card.color_identity.some((x) => !ci.includes(x))) {
      offColor.push(card.name);
      flag(card.name, 'Outside color identity');
    }
  }
  if (banned.length)
    issues.push({ code: 'banned', severity: 'error', message: `Banned in Commander: ${banned.join(', ')}.`, cards: banned });
  if (notLegal.length)
    issues.push({ code: 'not-legal', severity: 'error', message: `Not legal in Commander: ${notLegal.join(', ')}.`, cards: notLegal });
  if (offColor.length)
    issues.push({
      code: 'color-identity',
      severity: 'error',
      message: `Outside your commander's color identity: ${offColor.join(', ')}.`,
      cards: offColor,
    });

  // Singleton
  const counts = new Map<string, { card: Card; n: number }>();
  for (const c of deck.commanders) counts.set(c.name, { card: c, n: (counts.get(c.name)?.n ?? 0) + 1 });
  for (const dc of deck.cards) counts.set(dc.card.name, { card: dc.card, n: (counts.get(dc.card.name)?.n ?? 0) + dc.qty });
  const dupes: string[] = [];
  for (const [name, { card, n }] of counts) {
    const limit = copyLimit(card);
    if (n > limit) {
      dupes.push(limit === 1 ? `${name} (×${n})` : `${name} (×${n}, limit ${limit})`);
      flag(name, limit === 1 ? 'Singleton: only 1 copy allowed' : `Limit ${limit} copies`);
    }
  }
  if (dupes.length)
    issues.push({ code: 'singleton', severity: 'error', message: `Too many copies: ${dupes.join(', ')}.`, cards: [...counts.keys()].filter((n) => flags.get(n)?.some((f) => /copies|Singleton/.test(f))) });

  // Deck size
  if (total > DECK_SIZE) {
    issues.push({ code: 'size', severity: 'error', message: `The deck has ${total} cards. A Commander deck is exactly ${DECK_SIZE}, including the commander.` });
  } else if (total < DECK_SIZE) {
    issues.push({ code: 'size', severity: 'info', message: `${DECK_SIZE - total} cards left to reach ${DECK_SIZE}.` });
  }

  return { issues, flags, colorIdentity: ci, total };
}
