import type { Card, CategoryId } from '../types';
import { frontType, normalizedOracle } from './cardText';

/**
 * Best-guess sorting of a card into the template, from its type line and
 * rules text. It is a heuristic: users can always move a card or change tags.
 */
export interface Categorization {
  category: CategoryId;
  tags: CategoryId[];
  wipe: boolean;
}

const LAND_WORD = '(?:land|forest|island|swamp|mountain|plains|wastes)s?';

const RAMP: RegExp[] = [
  new RegExp(`search your library for [^.]*\\b${LAND_WORD}\\b`),
  /\badd (?:\{[wubrgcs0-9x]\}|one|two|three|four|five|x|that much|an amount of|an additional|\w+ mana)/,
  /\bcreate (?:a|an|one|two|three|four|five|x|that many|\w+) (?:tapped )?treasure/,
  new RegExp(`put (?:a|up to \\w+|any number of|those|that) [^.]*\\b${LAND_WORD} cards? [^.]*onto the battlefield`),
  /\bplay (?:an|two|three) additional lands?\b/,
  /\bspells you cast cost \{\d\} less\b/,
];

const REMOVAL: RegExp[] = [
  /\b(?:destroy|exile) (?:up to (?:one|two|three|x|\w+) )?(?:other |another )?target\b/,
  /\bcounter target\b[^.]*\b(?:spell|ability)\b/,
  /\breturn (?:up to \w+ )?target (?:nonland )?(?:permanent|creature|artifact|enchantment|planeswalker)s?[^.]* to (?:its|their) owner'?s?'? hands?/,
  /\bdeals? [^.]*\bdamage\b[^.]*\b(?:to|among) (?:any target|target (?:creature|planeswalker|permanent|attacking|blocking)|up to \w+ targets?|any number of targets?)/,
  /\b(?:target|each) (?:player|opponent) sacrifices\b/,
  /\bfights? (?:target|up to one target|another target)\b/,
  /\btarget (?:creature|permanent) [^.]*gets -\d+\/-\d+/,
  /\bowner of target (?:\w+ )?permanent shuffles it\b/,
];

const WIPE: RegExp[] = [
  /\b(?:destroy|exile) all (?!cards)[^.]*\b(?:creatures|permanents|artifacts|enchantments|planeswalkers|lands)\b/,
  /\b(?:destroy|exile) each (?:creature|nonland permanent|other creature|artifact|enchantment)\b/,
  /\ball (?:other )?(?:non\w+ )?creatures get -(?:\d+|x)\/-(?:\d+|x)/,
  /\beach (?:other )?creature gets -(?:\d+|x)\/-(?:\d+|x)/,
  /\bdeals? (?:\d+|x) damage to each (?:other )?(?:non\w+ )?(?:creature|creature and each planeswalker)/,
  /\breturn all [^.]*\b(?:creatures|permanents)\b[^.]* to (?:their|its) owners?'? hands?/,
  /\bsacrifices? all (?:creatures|permanents|nonland permanents)/,
];

const DRAW: RegExp[] = [
  /\bdraws? (?:a|an|one|two|three|four|five|six|seven|x|that many|\w+) (?:additional )?cards?\b/,
  /\bdraws? cards? equal to\b/,
  /\bcreate (?:a|an|one|two|three|x|\w+) clues?\b/,
  /\binvestigate\b/,
];

// "Whenever an opponent draws a card…" is a trigger, not you drawing.
const OTHERS_DRAW = /\bwhenever (?:an opponent|a player|each opponent|another player|that player) draws\b/;

const IMPULSE_EXILE = /\bexile the top (?:\w+ )?cards? of your library\b/;
const IMPULSE_PLAY = /\byou may (?:play|cast) (?:that card|those cards|them|it|cards exiled)/;

/** Split text into sentences so "you control" in one sentence doesn't leak into another. */
function clauses(text: string): string[] {
  return text.split(/[.\n]+/).map((s) => s.trim()).filter(Boolean);
}

function anyClause(text: string, patterns: RegExp[], reject?: RegExp): boolean {
  return clauses(text).some((c) => patterns.some((p) => p.test(c)) && !(reject && reject.test(c)));
}

// Effects aimed at your own things (flicker, sacrifice outlets) are not disruption.
const OWN_STUFF = /\byou (?:control|own)\b|\byour graveyard\b/;
const GRAVEYARD = /\bgraveyard\b/;

export function detectRoles(card: Card) {
  const text = normalizedOracle(card);
  const type = frontType(card);
  const isLand = /\bLand\b/.test(type);
  const backIsLand = !isLand && (card.card_faces?.slice(1).some((f) => /\bLand\b/.test(f.type_line ?? '')) ?? false);

  const wipe = anyClause(text, WIPE, GRAVEYARD);
  const removal = anyClause(text, REMOVAL, OWN_STUFF);
  // For spell // land cards, the land face's mana ability isn't ramp.
  const spellText = backIsLand ? normalizedOracle({ ...card, card_faces: card.card_faces?.slice(0, 1) }) : text;
  const ramp = !isLand && anyClause(spellText, RAMP);
  const draw =
    anyClause(text, DRAW, OTHERS_DRAW) ||
    card.keywords.includes('Investigate') ||
    (IMPULSE_EXILE.test(text) && IMPULSE_PLAY.test(text));

  return { isLand, backIsLand, wipe, removal, ramp, draw };
}

export function categorize(card: Card): Categorization {
  const r = detectRoles(card);
  const matched: CategoryId[] = [];
  if (r.isLand) matched.push('lands');
  if (r.wipe || r.removal) matched.push('disruption');
  if (r.ramp) matched.push('ramp');
  if (r.draw) matched.push('draw');

  // Priority for the primary category: land > board wipe > ramp > removal > draw > theme.
  let category: CategoryId = 'theme';
  if (r.isLand) category = 'lands';
  else if (r.wipe) category = 'disruption';
  else if (r.ramp) category = 'ramp';
  else if (r.removal) category = 'disruption';
  else if (r.draw) category = 'draw';

  if (r.backIsLand) matched.push('lands');

  const tags = [...new Set(matched)].filter((c) => c !== category);
  return { category, tags, wipe: r.wipe };
}
