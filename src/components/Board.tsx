import { useState } from 'react';
import type { CategoryId, Deck, DeckCard, GroupBy, SortBy, ViewMode } from '../types';
import { CATEGORIES, CATEGORY_BY_ID, WIPE_GUIDE, guideStatus, type CategoryDef } from '../lib/template';
import {
  COLOR_NAMES,
  COLOR_ORDER,
  PRIMARY_TYPES,
  cardColors,
  colorKey,
  primaryType,
} from '../lib/cardText';
import { CardTile } from './CardTile';

interface Props {
  deck: Deck;
  groupBy: GroupBy;
  sortBy: SortBy;
  view: ViewMode;
  showGhosts: boolean;
  flags: Map<string, string[]>;
  onOpen: (name: string) => void;
  onMove: (name: string, category: CategoryId) => void;
}

interface Group {
  key: string;
  title: string;
  items: DeckCard[];
  ghosts: DeckCard[];
  def?: CategoryDef;
}

const colorRank = (dc: DeckCard) => {
  const c = cardColors(dc.card);
  if (c.length === 0) return 10;
  if (c.length > 1) return 5 + c.length * 0.1;
  return COLOR_ORDER.indexOf(c[0]);
};

const comparators: Record<SortBy, (a: DeckCard, b: DeckCard) => number> = {
  name: () => 0,
  mv: (a, b) => a.card.cmc - b.card.cmc,
  color: (a, b) => colorRank(a) - colorRank(b),
  type: (a, b) => PRIMARY_TYPES.indexOf(primaryType(a.card)) - PRIMARY_TYPES.indexOf(primaryType(b.card)),
};

function sortCards(list: DeckCard[], sortBy: SortBy) {
  return [...list].sort((a, b) => comparators[sortBy](a, b) || a.card.name.localeCompare(b.card.name));
}

function buildGroups(deck: Deck, groupBy: GroupBy, showGhosts: boolean): Group[] {
  const cards = deck.cards;
  switch (groupBy) {
    case 'template':
      return CATEGORIES.map((def) => ({
        key: def.id,
        title: def.label,
        def,
        items: cards.filter((c) => c.category === def.id),
        ghosts: showGhosts ? cards.filter((c) => c.category !== def.id && c.tags.includes(def.id)) : [],
      }));
    case 'type':
      return PRIMARY_TYPES.map((t) => ({
        key: t,
        title: t === 'Other' ? 'Other' : `${t}s`.replace('Sorcerys', 'Sorceries'),
        items: cards.filter((c) => primaryType(c.card) === t),
        ghosts: [],
      }));
    case 'color':
      return [...COLOR_ORDER, 'M', 'C'].map((k) => ({
        key: k,
        title: COLOR_NAMES[k],
        items: cards.filter((c) => colorKey(c.card) === k),
        ghosts: [],
      }));
    case 'mv': {
      const isLand = (c: DeckCard) => primaryType(c.card) === 'Land';
      const buckets = [0, 1, 2, 3, 4, 5, 6, 7];
      return [
        ...buckets.map((n) => ({
          key: `mv${n}`,
          title: n === 7 ? 'Mana value 7+' : `Mana value ${n}`,
          items: cards.filter((c) => !isLand(c) && (n === 7 ? c.card.cmc >= 7 : c.card.cmc === n)),
          ghosts: [],
        })),
        { key: 'lands', title: 'Lands', items: cards.filter(isLand), ghosts: [] },
      ];
    }
  }
}

const sum = (list: DeckCard[]) => list.reduce((n, c) => n + c.qty, 0);

export function Board({ deck, groupBy, sortBy, view, showGhosts, flags, onOpen, onMove }: Props) {
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const groups = buildGroups(deck, groupBy, showGhosts).filter(
    (g) => groupBy === 'template' || g.items.length > 0,
  );
  const canDrop = groupBy === 'template';

  if (deck.cards.length === 0 && groupBy !== 'template') {
    return <p className="empty-board">No cards yet. Search above to add some.</p>;
  }

  return (
    <div className={`board view-${view}`}>
      {groups.map((g) => {
        const count = sum(g.items);
        const status = g.def ? guideStatus(count, g.def.min, g.def.max) : null;
        const wipes = g.key === 'disruption' ? sum(g.items.filter((c) => c.wipe)) : 0;
        return (
          <section
            key={g.key}
            className={`panel ${dropTarget === g.key ? 'drop' : ''}`}
            onDragOver={
              canDrop
                ? (e) => {
                    e.preventDefault();
                    setDropTarget(g.key);
                  }
                : undefined
            }
            onDragLeave={canDrop ? () => setDropTarget(null) : undefined}
            onDrop={
              canDrop
                ? (e) => {
                    e.preventDefault();
                    setDropTarget(null);
                    const name = e.dataTransfer.getData('text/plain');
                    if (name) onMove(name, g.key as CategoryId);
                  }
                : undefined
            }
          >
            <header className="panel-head">
              <div className="panel-title">
                <h3>{g.title}</h3>
                <span className="panel-count">{count}</span>
              </div>
              {g.def && status && (
                <>
                  <div className="guide-line">
                    <span>Guide {g.def.guide}</span>
                    <span className={`chip chip-${status.kind}`} title="The template is a guideline. Going over or under is fine.">
                      {status.text}
                    </span>
                  </div>
                  <div className={`meter meter-${status.kind}`}>
                    <div style={{ width: `${Math.min(100, (count / g.def.max) * 100)}%` }} />
                    <span className="meter-min" style={{ left: `${(g.def.min / g.def.max) * 100}%` }} />
                  </div>
                  {g.key === 'disruption' && (
                    <div className="guide-line sub">
                      <span>
                        Board wipes: <strong>{wipes}</strong> (guide {WIPE_GUIDE.guide})
                      </span>
                      <span>Targeted: {count - wipes}</span>
                    </div>
                  )}
                  {count === 0 && <p className="blurb">{g.def.blurb}</p>}
                </>
              )}
            </header>
            <div className="cards">
              {sortCards(g.items, sortBy).map((dc) => (
                <CardTile
                  key={dc.card.name}
                  card={dc.card}
                  qty={dc.qty}
                  view={view}
                  flags={flags.get(dc.card.name)}
                  wipe={dc.wipe && dc.category === 'disruption'}
                  draggable={canDrop}
                  onOpen={() => onOpen(dc.card.name)}
                />
              ))}
              {sortCards(g.ghosts, sortBy).map((dc) => (
                <CardTile
                  key={`ghost-${dc.card.name}`}
                  card={dc.card}
                  qty={dc.qty}
                  view={view}
                  ghostOf={CATEGORY_BY_ID[dc.category].label}
                  draggable={canDrop}
                  onOpen={() => onOpen(dc.card.name)}
                />
              ))}
              {canDrop && g.items.length === 0 && g.ghosts.length === 0 && (
                <div className="drop-hint">Drop cards here</div>
              )}
            </div>
            {g.ghosts.length > 0 && (
              <footer className="panel-foot">+{sum(g.ghosts)} also fit here (not counted)</footer>
            )}
          </section>
        );
      })}
    </div>
  );
}
