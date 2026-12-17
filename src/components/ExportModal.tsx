import { useEffect, useState } from 'react';
import type { Deck } from '../types';
import { deckToText, downloadText, safeFilename } from '../lib/export';

export function ExportModal({ deck, onClose }: { deck: Deck; onClose: () => void }) {
  const [headers, setHeaders] = useState(false);
  const [copied, setCopied] = useState(false);
  const text = deckToText(deck, headers);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal export-modal" role="dialog" aria-label="Export decklist">
        <div className="card-modal-head">
          <h2>Export decklist</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <label className="check">
          <input type="checkbox" checked={headers} onChange={(e) => setHeaders(e.target.checked)} />
          Group by template category (plain lists import more easily into other sites)
        </label>
        <textarea readOnly value={text} rows={18} onFocus={(e) => e.target.select()} />
        <div className="modal-actions">
          <button className="btn primary" onClick={copy}>
            {copied ? 'Copied!' : 'Copy to clipboard'}
          </button>
          <button className="btn" onClick={() => downloadText(`${safeFilename(deck.name)}.txt`, text)}>
            Download .txt
          </button>
        </div>
      </div>
    </div>
  );
}
