import { describe, expect, test } from 'vitest';
import { timeAgo } from './DeckList';

describe('timeAgo', () => {
  const now = Date.UTC(2026, 0, 10, 12);
  test('recent edits', () => {
    expect(timeAgo(now - 10_000, now)).toBe('just now');
    expect(timeAgo(now - 5 * 60_000, now)).toMatch(/5 minutes ago/);
  });
  test('older edits', () => {
    expect(timeAgo(now - 3 * 3600_000, now)).toMatch(/3 hours ago/);
    expect(timeAgo(now - 86400_000, now)).toMatch(/yesterday/);
    expect(timeAgo(now - 14 * 86400_000, now)).toMatch(/2 weeks ago/);
  });
});
