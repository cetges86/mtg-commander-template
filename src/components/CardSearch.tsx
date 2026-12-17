import { useEffect, useRef, useState } from 'react';
import type { Card } from '../types';
import { searchCards } from '../lib/scryfall';
import { imageFor } from '../lib/cardText';
import { categorize } from '../lib/categorize';
import { CATEGORY_BY_ID } from '../lib/template';

interface Props {
  /** Scryfall query fragment always added to the user's text (e.g. "is:commander"). */
  baseQuery: string;
  /** Optional colour-identity fragment the user can switch off. */
  identityQuery?: string;
  placeholder: string;
  onPick: (card: Card) => void;
  /** Card name → quantity already in the deck. */
  inDeck?: Map<string, number>;
  showCategory?: boolean;
  autoFocus?: boolean;
  /** Set from outside to fill in and run a search (n changes on every request). */
  request?: { text: string; n: number };
}

export function CardSearch({ baseQuery, identityQuery, placeholder, onPick, inDeck, showCategory, autoFocus, request }: Props) {
  const [text, setText] = useState('');
  const [onlyLegal, setOnlyLegal] = useState(true);
  const [inIdentity, setInIdentity] = useState(true);
  const [results, setResults] = useState<Card[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<string | null>(null);
  /** The text the current results belong to; results for older text can't be clicked. */
  const [resultsFor, setResultsFor] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!request) return;
    setText(request.text);
    setLastAdded(null);
    setOpen(true);
    root.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    input.current?.focus({ preventScroll: true });
  }, [request]);

  useEffect(() => {
    const q = text.trim();
    if (q.length < 2) {
      setResults([]);
      setTotal(0);
      setError(null);
      return;
    }
    // Parentheses keep an "or" in the user's text from escaping the filters added after it.
    const parts = [`(${q})`, baseQuery, 'game:paper'];
    if (onlyLegal) parts.push('legal:commander');
    if (identityQuery && inIdentity) parts.push(identityQuery);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await searchCards(parts.filter(Boolean).join(' '), controller.signal);
        setResults(r.cards.slice(0, 60));
        setResultsFor(text);
        setTotal(r.total);
        setError(null);
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setError((e as Error).message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text, baseQuery, identityQuery, onlyLegal, inIdentity]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const pick = (card: Card) => {
    onPick(card);
    setLastAdded(card.name);
  };

  const stale = loading || resultsFor !== text;

  return (
    <div className="search" ref={root}>
      <div className="search-bar">
        <input
          ref={input}
          type="search"
          value={text}
          autoFocus={autoFocus}
          placeholder={placeholder}
          onChange={(e) => {
            setText(e.target.value);
            setLastAdded(null);
            // Open on typing only: a filter change re-running the search shouldn't pop results open.
            setOpen(true);
          }}
          onFocus={() => results.length && setOpen(true)}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        />
        {loading && <span className="spinner" aria-label="Searching" />}
        <label className="check">
          <input type="checkbox" checked={onlyLegal} onChange={(e) => setOnlyLegal(e.target.checked)} />
          Commander-legal only
        </label>
        {identityQuery && (
          <label className="check">
            <input type="checkbox" checked={inIdentity} onChange={(e) => setInIdentity(e.target.checked)} />
            In color identity
          </label>
        )}
      </div>
      {open && text.trim().length >= 2 && (
        <div className="search-results">
          <div className="search-meta">
            {error ? (
              <span className="error-text">{error}</span>
            ) : (
              <span>
                {total === 0 ? 'No cards found.' : `${total} card${total === 1 ? '' : 's'}`}
                {total > results.length && `, showing the ${results.length} most played`}
                {lastAdded && <strong className="added"> · Added {lastAdded}</strong>}
              </span>
            )}
            <span className="hint">
              Tip: Scryfall syntax works, e.g. <code>o:"draw a card" t:instant</code>
            </span>
            <button className="link" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
          <div className={`result-grid ${stale ? 'stale' : ''}`} aria-busy={stale}>
            {results.map((card) => {
              const qty = inDeck?.get(card.name);
              return (
                <button
                  key={card.id}
                  className="result"
                  disabled={stale}
                  onClick={() => pick(card)}
                  title={`Add ${card.name}`}
                >
                  <img src={imageFor(card, 'normal')} alt={card.name} loading="lazy" />
                  {showCategory && (
                    <span className="result-cat">{CATEGORY_BY_ID[categorize(card).category].label}</span>
                  )}
                  {qty ? <span className="result-qty">In deck ×{qty}</span> : null}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
