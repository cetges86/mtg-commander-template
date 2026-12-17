import type { Deck } from '../types';
import { imageFor } from '../lib/cardText';
import { deckColorIdentity, deckTotal } from '../lib/rules';
import { DECK_SIZE } from '../lib/template';
import { ColorPips } from './Mana';
import { Icon } from './Icon';

interface Props {
  decks: Deck[];
  activeId: string;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

/** "just now", "5 minutes ago", "yesterday", … */
export function timeAgo(ms: number, now = Date.now()): string {
  const s = Math.round((ms - now) / 1000);
  if (s > -45) return 'just now';
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ['minute', 60],
    ['hour', 3600],
    ['day', 86400],
    ['week', 604800],
    ['month', 2629800],
    ['year', 31557600],
  ];
  let unit: Intl.RelativeTimeFormatUnit = 'minute';
  let size = 60;
  for (const [u, n] of steps) if (-s >= n) [unit, size] = [u, n];
  return relative.format(Math.round(s / size), unit);
}

/** Saved decks, most recently edited first. */
export function DeckList({ decks, activeId, onSelect, onCreate, onDuplicate, onDelete }: Props) {
  const sorted = [...decks].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <section className="side-card deck-list">
      <div className="side-head">
        <h3>
          Decks <span className="count">{decks.length}</span>
        </h3>
        <button className="btn ghost small" onClick={onCreate}>
          <Icon name="plus" size={14} /> New
        </button>
      </div>
      <ul>
        {sorted.map((d) => {
          const commander = d.commanders[0];
          const art = commander && (imageFor(commander, 'art_crop') ?? imageFor(commander, 'normal'));
          const total = deckTotal(d);
          const name = d.name.trim() || 'Untitled deck';
          return (
            <li key={d.id} className={d.id === activeId ? 'active' : ''}>
              <button className="deck-item" onClick={() => onSelect(d.id)} aria-current={d.id === activeId}>
                <span className="deck-thumb" style={art ? { backgroundImage: `url("${art}")` } : undefined}>
                  {!art && name[0].toUpperCase()}
                </span>
                <span className="deck-meta">
                  <span className="deck-name">{name}</span>
                  <span className="deck-sub">
                    {commander ? (
                      <ColorPips colors={deckColorIdentity(d)} size={12} />
                    ) : (
                      <span>No commander</span>
                    )}
                    <span className={total === DECK_SIZE ? 'complete' : ''}>
                      {total}/{DECK_SIZE}
                    </span>
                    <span>· {timeAgo(d.updatedAt)}</span>
                  </span>
                </span>
              </button>
              <span className="deck-actions">
                <button className="icon-btn" title="Duplicate deck" aria-label={`Duplicate ${name}`} onClick={() => onDuplicate(d.id)}>
                  <Icon name="copy" size={14} />
                </button>
                <button
                  className="icon-btn danger"
                  title="Delete deck"
                  aria-label={`Delete ${name}`}
                  onClick={() => confirm(`Delete "${name}"? This can't be undone.`) && onDelete(d.id)}
                >
                  <Icon name="trash" size={14} />
                </button>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
