import { useEffect, useState } from 'react';
import type { Card, CategoryId, DeckCard } from '../types';
import { fullOracle, imageFor, isDoubleFacedImage } from '../lib/cardText';
import { CATEGORIES } from '../lib/template';
import { copyLimit } from '../lib/rules';
import { ManaCost } from './Mana';

interface Props {
  card: Card;
  /** Present for cards in the 99, absent for commanders. */
  entry?: DeckCard;
  flags?: string[];
  onClose: () => void;
  onMove?: (c: CategoryId) => void;
  onToggleTag?: (c: CategoryId) => void;
  onSetWipe?: (w: boolean) => void;
  onSetQty?: (q: number) => void;
  onReset?: () => void;
  onRemove: () => void;
}

export function CardModal({ card, entry, flags, onClose, onMove, onToggleTag, onSetWipe, onSetQty, onReset, onRemove }: Props) {
  const [face, setFace] = useState(0);
  const dfc = isDoubleFacedImage(card);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const showWipe = entry && (entry.category === 'disruption' || entry.tags.includes('disruption'));
  const limit = copyLimit(card);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal card-modal" role="dialog" aria-label={card.name}>
        <div className="card-modal-image">
          <img src={imageFor(card, 'large', face)} alt={card.name} />
          {dfc && (
            <button className="btn" onClick={() => setFace(face ? 0 : 1)}>
              ↻ Flip
            </button>
          )}
        </div>
        <div className="card-modal-body">
          <div className="card-modal-head">
            <h2>{card.name}</h2>
            <button className="icon-btn" onClick={onClose} aria-label="Close">
              ×
            </button>
          </div>
          <div className="type-line">
            <ManaCost cost={card.mana_cost} /> <span>{card.type_line}</span>
          </div>
          <p className="oracle">{fullOracle(card)}</p>
          {card.game_changer && (
            <p className="note">This card is on the Commander Game Changers list, which affects bracket ratings.</p>
          )}
          {flags?.length ? (
            <ul className="flag-list">
              {flags.map((f) => (
                <li key={f}>⚠ {f}</li>
              ))}
            </ul>
          ) : null}

          {entry && onMove && onToggleTag && (
            <>
              <h4>Counts toward</h4>
              <div className="choices">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    className={entry.category === c.id ? 'active' : ''}
                    onClick={() => onMove(c.id)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <h4>Also fits in</h4>
              <p className="hint">Shown as a faded copy in those groups. It doesn't count toward their totals.</p>
              <div className="tag-list">
                {CATEGORIES.filter((c) => c.id !== entry.category).map((c) => (
                  <label key={c.id} className="check">
                    <input type="checkbox" checked={entry.tags.includes(c.id)} onChange={() => onToggleTag(c.id)} />
                    {c.label}
                  </label>
                ))}
              </div>
              {showWipe && onSetWipe && (
                <label className="check wipe-check">
                  <input type="checkbox" checked={entry.wipe} onChange={(e) => onSetWipe(e.target.checked)} />
                  This is a board wipe
                </label>
              )}
              {onReset && (
                <button className="link" onClick={onReset}>
                  Reset to automatic categorization
                </button>
              )}
            </>
          )}

          <div className="modal-actions">
            {entry && onSetQty && (limit > 1 || entry.qty > 1) && (
              <div className="qty">
                <button className="btn" onClick={() => onSetQty(entry.qty - 1)} aria-label="Remove one">
                  −
                </button>
                <span>{entry.qty}</span>
                <button className="btn" onClick={() => onSetQty(entry.qty + 1)} aria-label="Add one">
                  +
                </button>
              </div>
            )}
            {card.scryfall_uri && (
              <a className="btn" href={card.scryfall_uri} target="_blank" rel="noreferrer">
                View on Scryfall
              </a>
            )}
            <button className="btn danger" onClick={onRemove}>
              {entry ? 'Remove from deck' : 'Remove as commander'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
