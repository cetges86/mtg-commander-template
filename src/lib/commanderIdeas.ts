import type { Card } from '../types';
import { frontType, normalizedOracle } from './cardText';

/**
 * Ideas based on the chosen commander: an EDHREC link, and Scryfall searches
 * matched to what the commander's rules text cares about.
 *
 * Queries may use Scryfall's community "oracle tags" (otag:), which tag
 * cards by function (ramp, removal, sac outlet, …). The search box adds the
 * deck's colour identity and Commander legality on top.
 */
export interface Suggestion {
  label: string;
  query: string;
  why: string;
}

/** EDHREC page slug for a card name: "Atraxa, Praetors' Voice" → "atraxa-praetors-voice". */
export function edhrecSlug(name: string): string {
  return name
    .split(' // ')[0]
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** EDHREC commander page. Partner pairs are joined in alphabetical order, as EDHREC does. */
export function edhrecUrl(commanders: Card[]): string {
  const slugs = commanders.map((c) => edhrecSlug(c.name)).sort();
  return `https://edhrec.com/commanders/${slugs.join('-')}`;
}

/** Searches by template role. Results come back ordered by EDHREC popularity, so these surface staples. */
export function roleSearches(colorIdentity: string[]): Suggestion[] {
  const list: Suggestion[] = [
    { label: 'Ramp', query: 'otag:ramp -t:land', why: 'Popular mana rocks, dorks and land searches in your colors.' },
    { label: 'Card draw', query: 'otag:card-advantage -t:land', why: 'Popular draw and card-advantage cards in your colors.' },
    { label: 'Removal', query: 'otag:removal -otag:board-wipe', why: 'Popular targeted removal in your colors.' },
    { label: 'Board wipes', query: 'otag:board-wipe', why: 'Popular board wipes in your colors.' },
    { label: 'Tutors', query: 'otag:tutor', why: 'Cards that search your library for a specific card.' },
    { label: 'Protection', query: 'otag:protection -t:land', why: 'Ways to protect your commander and key pieces.' },
    { label: 'Utility lands', query: 't:land -t:basic', why: 'Popular nonbasic lands in your colors.' },
  ];
  if (colorIdentity.includes('U')) {
    list.splice(4, 0, { label: 'Counterspells', query: 'otag:counterspell', why: 'Popular counterspells.' });
  }
  return list;
}

interface ThemeRule {
  test: RegExp;
  suggestions: Suggestion[];
}

const THEMES: ThemeRule[] = [
  {
    test: /\+1\/\+1 counters?|\bproliferate\b/,
    suggestions: [
      { label: '+1/+1 counters', query: 'o:"+1/+1 counter"', why: 'Your commander uses +1/+1 counters.' },
      { label: 'Counter doublers', query: 'otag:counter-doubler', why: 'Get more out of every counter.' },
      { label: 'Proliferate', query: 'o:proliferate', why: 'Add more of the counters you already have.' },
    ],
  },
  {
    test: /-1\/-1 counters?/,
    suggestions: [{ label: '-1/-1 counters', query: 'o:"-1/-1 counter"', why: 'Your commander uses -1/-1 counters.' }],
  },
  {
    test: /\bcreate[^.]*\btokens?\b|\btokens? you control\b|\bwhenever a (?:creature )?token\b/,
    suggestions: [
      { label: 'Token makers', query: 'o:create o:"creature token"', why: 'Your commander makes or rewards tokens.' },
      { label: 'Token payoffs', query: 'o:"tokens you control" or o:"whenever a creature token"', why: 'Cards that reward a board full of tokens.' },
      { label: 'Token doublers', query: 'otag:token-doubler', why: 'Double every token you make.' },
    ],
  },
  {
    test: /\bsacrifices? (?:a|an|another|one or more)\b|\bdies\b|\bwhenever [^.]*\bdie\b/,
    suggestions: [
      { label: 'Sac outlets', query: 'otag:sac-outlet', why: 'Your commander cares about sacrificing or creatures dying.' },
      { label: 'Death triggers', query: 'o:"whenever another creature you control dies" or o:"whenever a creature you control dies"', why: 'Payoffs for creatures dying.' },
    ],
  },
  {
    test: /\bgraveyard\b|\bmill\b/,
    suggestions: [
      { label: 'Self-mill', query: 'otag:self-mill', why: 'Your commander uses the graveyard. Fill it up.' },
      { label: 'Reanimation', query: 'otag:reanimate', why: 'Bring creatures back from the graveyard.' },
    ],
  },
  {
    // Not plain "whenever you cast": "cast a Vampire spell" or "cast an Aura spell" isn't spellslinger.
    test: /\binstants? (?:or|and) sorcer(?:y|ies)\b|\bnoncreature spells?\b|\bwhenever you cast (?:a|an|your first|your second)? ?(?:instant|sorcery|spell)\b|\bmagecraft\b/,
    suggestions: [
      { label: 'Spell payoffs', query: 'o:"whenever you cast an instant or sorcery" or o:"whenever you cast a noncreature spell"', why: 'Your commander rewards casting spells.' },
      { label: 'Spell copying', query: 'otag:copy-spell', why: 'Copy your best instants and sorceries.' },
      { label: 'Cost reducers', query: 'otag:cost-reducer', why: 'Cast more spells each turn.' },
    ],
  },
  {
    test: /\bartifacts?\b/,
    suggestions: [
      { label: 'Artifact payoffs', query: 'o:"artifacts you control" or o:"whenever an artifact" or o:"artifact you control"', why: 'Your commander cares about artifacts.' },
      { label: 'Artifact creatures', query: 't:artifact t:creature', why: 'Artifacts that also fight.' },
    ],
  },
  {
    test: /\benchantments?\b|\bauras?\b|\bconstellation\b/,
    suggestions: [
      { label: 'Enchantment payoffs', query: 'o:"whenever you cast an enchantment" or o:"enchantments you control" or o:constellation', why: 'Your commander cares about enchantments.' },
      { label: 'Auras', query: 't:aura', why: 'Auras to put on your commander or creatures.' },
    ],
  },
  {
    test: /\bequip(?:ment|ped)?\b/,
    suggestions: [
      { label: 'Equipment', query: 't:equipment', why: 'Your commander cares about Equipment.' },
      { label: 'Equipment payoffs', query: 'o:"equipped creature" t:creature or o:"for each equipment"', why: 'Creatures and cards that reward Equipment.' },
    ],
  },
  {
    // Not plain "land card": Thrasios's "if it's a land card" isn't a lands deck.
    test: /\blandfall\b|\blands? (?:you control )?enters?\b|\badditional lands?\b|\bland cards? from your graveyard\b/,
    suggestions: [
      { label: 'Landfall', query: 'o:landfall', why: 'Your commander cares about lands entering.' },
      { label: 'Extra land drops', query: 'o:"play an additional land" or o:"play two additional lands"', why: 'Play more lands each turn.' },
      { label: 'Fetch lands', query: 't:land o:"search your library for a"', why: 'Lands that trigger landfall twice.' },
    ],
  },
  {
    test: /\bgains? life\b|\blifelink\b|\bgain life\b/,
    suggestions: [
      { label: 'Lifegain', query: 'otag:lifegain', why: 'Your commander cares about gaining life.' },
      { label: 'Lifegain payoffs', query: 'o:"whenever you gain life"', why: 'Cards that reward gaining life.' },
    ],
  },
  {
    test: /\bwhenever you draw\b|\bsecond card\b/,
    suggestions: [{ label: 'Draw payoffs', query: 'o:"whenever you draw"', why: 'Your commander rewards drawing cards.' }],
  },
  {
    test: /\bdiscards?\b/,
    suggestions: [{ label: 'Wheels & discard', query: 'otag:wheel or o:madness or o:"discard a card" o:"draw"', why: 'Your commander cares about discarding.' }],
  },
  {
    test: /\bwhenever ~ attacks\b|\bcombat damage to a player\b|\battacking creatures?\b|\bwhenever [^.]* attacks\b/,
    suggestions: [
      { label: 'Evasion', query: 'otag:evasion t:creature', why: 'Your commander rewards attacking. Get through blockers.' },
      { label: 'Extra combats', query: 'otag:extra-combat', why: 'More attack triggers.' },
    ],
  },
  {
    test: /\bwhen(?:ever)? (?:~|a creature|another creature|a nontoken creature|one or more)[^.]* enters?\b/,
    suggestions: [
      { label: 'Blink', query: 'otag:blink', why: 'Re-trigger enters-the-battlefield abilities.' },
      { label: 'ETB creatures', query: 't:creature o:"when this creature enters"', why: 'Creatures with enters-the-battlefield value.' },
    ],
  },
  {
    test: /\btreasures?\b/,
    suggestions: [{ label: 'Treasure', query: 'o:treasure', why: 'Your commander cares about Treasure.' }],
  },
  {
    test: /\btop card of your library\b/,
    suggestions: [{ label: 'Top of library', query: 'o:"top card of your library"', why: 'Your commander uses the top of your library.' }],
  },
  {
    test: /\bflying\b/,
    suggestions: [{ label: 'Flyers', query: 't:creature kw:flying', why: 'Your commander mentions flying.' }],
  },
];

function plural(type: string): string[] {
  const t = type.toLowerCase();
  const irregular: Record<string, string> = { mouse: 'mice', ox: 'oxen', fungus: 'fungi', octopus: 'octopuses', dwarf: 'dwarves', elf: 'elves', wolf: 'wolves', werewolf: 'werewolves' };
  const forms = [t];
  if (irregular[t]) forms.push(irregular[t]);
  else if (/(?:s|x|ch|sh)$/.test(t)) forms.push(`${t}es`);
  else forms.push(`${t}s`);
  return forms;
}

/**
 * The commander's rules text, without lines that only list its own keywords
 * ("Flying, vigilance, deathtouch, lifelink"). Having lifelink doesn't make a lifegain deck.
 */
function themeText(commanders: Card[]): string {
  return commanders
    .map((c) => {
      const keywords = c.keywords.map((k) => k.toLowerCase());
      return normalizedOracle(c)
        .split('\n')
        .filter((line) => {
          const items = line.split(',').map((i) => i.trim()).filter(Boolean);
          return !(items.length && items.every((i) => keywords.some((k) => i === k || i.startsWith(`${k} `))));
        })
        .join('\n');
    })
    .join('\n');
}

/** Creature types the commander's text talks about (e.g. "other Elves you control"). */
export function tribesMentioned(commanders: Card[], creatureTypes: string[]): string[] {
  const text = themeText(commanders);
  return creatureTypes.filter((type) =>
    plural(type).some((form) => new RegExp(`(?:^|[^a-z-])${form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z])`).test(text)),
  );
}

/** Theme searches for the commander, most specific first, without duplicates. */
export function themeSuggestions(commanders: Card[], creatureTypes: string[] = []): Suggestion[] {
  if (!commanders.length) return [];
  const text = themeText(commanders);
  const out: Suggestion[] = [];

  for (const type of tribesMentioned(commanders, creatureTypes)) {
    out.push(
      { label: plural(type)[1].replace(/^./, (c) => c.toUpperCase()), query: `t:"${type}"`, why: `Your commander cares about ${type}s.` },
      {
        label: `${type} support`,
        // Regex with word boundaries: a plain o:"elf" would also match "itself".
        query: `o:/${plural(type).map((f) => `\\b${f}\\b`).join('|')}/ -t:"${type}"`,
        why: `Non-${type} cards that mention ${plural(type)[1]}.`,
      },
    );
  }
  const power = text.match(/\bpower (\d+) or greater\b/);
  if (power) {
    out.push({ label: `Power ${power[1]}+`, query: `t:creature pow>=${power[1]}`, why: `Your commander cares about creatures with power ${power[1]} or greater.` });
  }
  for (const rule of THEMES) {
    if (rule.test.test(text)) out.push(...rule.suggestions);
  }
  // Commander's own creature types are a reasonable fallback idea.
  if (!out.length) {
    const subtypes = frontType(commanders[0]).split('—')[1]?.trim().split(/\s+/) ?? [];
    const tribe = subtypes.find((s) => creatureTypes.includes(s));
    if (tribe) out.push({ label: `${tribe} creatures`, query: `t:"${tribe}"`, why: `Shares a creature type with your commander.` });
  }

  const seen = new Set<string>();
  return out.filter((s) => (seen.has(s.query) ? false : (seen.add(s.query), true))).slice(0, 12);
}
