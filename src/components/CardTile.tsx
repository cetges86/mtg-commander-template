import type { Card, ViewMode } from '../types';
import { imageFor } from '../lib/cardText';
import { ManaCost } from './Mana';

interface Props {
  card: Card;
  qty: number;
  view: ViewMode;
  flags?: string[];
  /** Set when this is a ghost copy of a card whose primary category is elsewhere. */
  ghostOf?: string;
  wipe?: boolean;
  draggable?: boolean;
  onOpen: () => void;
}

export function CardTile({ card, qty, view, flags, ghostOf, wipe, draggable, onOpen }: Props) {
  const flagged = !!flags?.length;
  const title = [
    card.name,
    ghostOf && `Counts toward ${ghostOf}; also fits here`,
    ...(flags ?? []).map((f) => `⚠ ${f}`),
  ]
    .filter(Boolean)
    .join('\n');
  const className = ['tile', ghostOf && 'ghost', flagged && 'flagged'].filter(Boolean).join(' ');
  const dragProps = draggable
    ? {
        draggable: true,
        onDragStart: (e: React.DragEvent) => {
          e.dataTransfer.setData('text/plain', card.name);
          e.dataTransfer.effectAllowed = 'move';
        },
      }
    : {};

  if (view === 'list') {
    return (
      <button className={`${className} row`} onClick={onOpen} title={title} {...dragProps}>
        <span className="row-qty">{qty}</span>
        <span className="row-name">
          {card.name}
          {wipe && <span className="mini-tag">wipe</span>}
          {ghostOf && <span className="mini-tag">in {ghostOf}</span>}
        </span>
        {flagged && <span className="flag-dot" aria-label="Rule issue">!</span>}
        <ManaCost cost={card.mana_cost} />
      </button>
    );
  }

  return (
    <button className={className} onClick={onOpen} title={title} {...dragProps}>
      <img src={imageFor(card, 'normal')} alt={card.name} loading="lazy" draggable={false} />
      {qty > 1 && <span className="qty-badge">×{qty}</span>}
      {flagged && <span className="flag-badge">{flags![0]}</span>}
      {ghostOf && <span className="ghost-badge">in {ghostOf}</span>}
      {wipe && !ghostOf && <span className="wipe-badge">Wipe</span>}
    </button>
  );
}
